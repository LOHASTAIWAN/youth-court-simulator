import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import worker from "../worker.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_FILE = "/tmp/youth_court_loadtest_kv.json";

// Persistent Disk-Backed Cloudflare KV Emulator (supports put, get, list+metadata, delete)
class PersistentKV {
  constructor(filePath) {
    this.filePath = filePath;
    this.store = new Map();
    this.load();
  }
  load() {
    if (fs.existsSync(this.filePath)) {
      const raw = JSON.parse(fs.readFileSync(this.filePath, "utf8"));
      this.store = new Map(Object.entries(raw));
    }
  }
  flush() {
    fs.writeFileSync(this.filePath, JSON.stringify(Object.fromEntries(this.store)), "utf8");
  }
  async put(key, value, opts = {}) {
    this.store.set(key, { value: String(value), metadata: opts.metadata || null });
    this.flush();
  }
  async get(key) {
    const entry = this.store.get(key);
    return entry ? entry.value : null;
  }
  async delete(key) {
    this.store.delete(key);
    this.flush();
  }
  async list({ prefix = "", limit = 1000 } = {}) {
    const keys = [];
    for (const [name, entry] of this.store.entries()) {
      if (name.startsWith(prefix)) {
        keys.push({ name, metadata: entry.metadata });
        if (keys.length >= limit) break;
      }
    }
    return { keys, list_complete: true };
  }
}

function startWorkerServer(kv) {
  return new Promise((resolve) => {
    const server = http.createServer(async (req, res) => {
      const chunks = [];
      for await (const ch of req) chunks.push(ch);
      const bodyBuf = Buffer.concat(chunks);
      const url = `http://127.0.0.1:${server.address().port}${req.url}`;
      const fetchReq = new Request(url, {
        method: req.method,
        headers: req.headers,
        body: ["GET", "HEAD", "OPTIONS"].includes(req.method) ? undefined : bodyBuf
      });
      const workerRes = await worker.fetch(fetchReq, { COURT_KV: kv });
      res.writeHead(workerRes.status, Object.fromEntries(workerRes.headers.entries()));
      res.end(Buffer.from(await workerRes.arrayBuffer()));
    });
    server.listen(0, "127.0.0.1", () => {
      resolve({ server, baseUrl: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return sorted[idx];
}

async function runLoadTest() {
  if (fs.existsSync(DB_FILE)) fs.unlinkSync(DB_FILE);

  // Build 50 concurrent virtual students: 28 in class 301 + 22 in class 302
  const students = [];
  for (let i = 1; i <= 28; i++) {
    students.push({
      classCode: "301",
      seat: String(i),
      studentId: `1130${String(i).padStart(3, "0")}`,
      name: `301學生${String(i).padStart(2, "0")}`,
      gender: i <= 14 ? "男" : "女"
    });
  }
  for (let i = 1; i <= 22; i++) {
    students.push({
      classCode: "302",
      seat: String(i),
      studentId: `1131${String(i).padStart(3, "0")}`,
      name: `302學生${String(i).padStart(2, "0")}`,
      gender: i <= 11 ? "男" : "女"
    });
  }

  const kv1 = new PersistentKV(DB_FILE);
  const { server: server1, baseUrl } = await startWorkerServer(kv1);
  const caseId = "1-1";
  const roles = ["perpetrator", "victim", "lawyer", "passerby", "troll"];

  console.log("=== [Phase 1] 50 位學生同時登入＋送出 Threads 串文＋投下四象限便利貼（100 併發寫入）===");
  const writeLatencies = [];
  const tStart = performance.now();

  const writeTasks = students.flatMap((st, idx) => {
    const guilty = idx % 2 === 0;
    const severity = (idx % 10) + 1;
    const quadrant = guilty ? (severity >= 6 ? "Q1" : "Q4") : (severity >= 6 ? "Q2" : "Q3");

    const voteTask = (async () => {
      const t0 = performance.now();
      const r = await fetch(baseUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "upsert_vote",
          classCode: st.classCode,
          caseId,
          studentId: st.studentId,
          seat: st.seat,
          name: st.name,
          gender: st.gender,
          guilty,
          severity,
          quadrant,
          sentenceIdx: severity <= 2 ? 0 : severity <= 5 ? 2 : 4,
          score: severity * 10,
          reason: `${st.name} 的初版白板投票理由（強度${severity}）`,
          colorIdx: idx % 6
        })
      });
      const dt = performance.now() - t0;
      writeLatencies.push(dt);
      const data = await r.json();
      assert.equal(r.status, 200);
      assert.equal(data.ok, true);
      return data;
    })();

    const postTask = (async () => {
      const t0 = performance.now();
      const r = await fetch(baseUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "upsert_post",
          classCode: st.classCode,
          topicKey: caseId,
          platform: "threads",
          studentId: st.studentId,
          seat: st.seat,
          author: `${st.classCode} ${st.seat}號 ${st.name}`,
          roleId: roles[idx % roles.length],
          text: `${st.name} 針對案號 ${caseId} 發表第一則 Threads 討論觀點！`
        })
      });
      const dt = performance.now() - t0;
      writeLatencies.push(dt);
      const data = await r.json();
      assert.equal(r.status, 200);
      assert.equal(data.ok, true);
      return data;
    })();

    return [voteTask, postTask];
  });

  await Promise.all(writeTasks);
  const totalWriteMs = Math.round(performance.now() - tStart);
  writeLatencies.sort((a, b) => a - b);
  const avgWrite = (writeLatencies.reduce((a, b) => a + b, 0) / writeLatencies.length).toFixed(1);
  console.log(`✅ 100 筆併發寫入（50票＋50串文）全數成功！總耗時：${totalWriteMs} ms｜平均：${avgWrite} ms｜P95：${percentile(writeLatencies, 95).toFixed(1)} ms｜最大：${writeLatencies.at(-1).toFixed(1)} ms`);

  console.log("\n=== [Phase 2] 50 位學生同時拉取班級即時畫面並驗證「嚴格班級隔離」 ===");
  const readLatencies = [];
  const readResults = await Promise.all(students.map(async (st) => {
    const t0 = performance.now();
    const r = await fetch(`${baseUrl}/api/sync?class=${st.classCode}&case=${caseId}&topic=${caseId}`);
    const dt = performance.now() - t0;
    readLatencies.push(dt);
    const data = await r.json();
    assert.equal(r.status, 200);
    assert.equal(data.ok, true);
    if (st.classCode === "301") {
      assert.equal(data.votes.length, 28, "301班應剛好有28票");
      assert.equal(data.threadsPosts.length, 28, "301班應剛好有28則串文");
      assert.ok(data.votes.every((v) => v.classCode === "301"), "301班不可混入他班投票");
      assert.ok(data.threadsPosts.every((p) => p.classCode === "301"), "301班不可混入他班串文");
    } else {
      assert.equal(data.votes.length, 22, "302班應剛好有22票");
      assert.equal(data.threadsPosts.length, 22, "302班應剛好有22則串文");
      assert.ok(data.votes.every((v) => v.classCode === "302"), "302班不可混入他班投票");
      assert.ok(data.threadsPosts.every((p) => p.classCode === "302"), "302班不可混入他班串文");
    }
    return data;
  }));
  readLatencies.sort((a, b) => a - b);
  const avgRead = (readLatencies.reduce((a, b) => a + b, 0) / readLatencies.length).toFixed(1);
  console.log(`✅ 50 人同時同步查詢完成！班級隔離 100% 通過（301班=28人、302班=22人）｜平均：${avgRead} ms｜P95：${percentile(readLatencies, 95).toFixed(1)} ms`);

  console.log("\n=== [Phase 3] 驗證「每人限1票1串文（修改更新不重複）」與「禁止學生刪除」 ===");
  await Promise.all(students.map(async (st) => {
    const r = await fetch(baseUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "upsert_post",
        classCode: st.classCode,
        topicKey: caseId,
        platform: "threads",
        studentId: st.studentId,
        seat: st.seat,
        author: `${st.classCode} ${st.seat}號 ${st.name}`,
        roleId: "lawyer",
        text: `${st.name} 討論後修改更新後的第二版觀點！`
      })
    });
    const d = await r.json();
    assert.equal(d.ok, true);
    assert.equal(d.edited, true, "重複送出應標記為修改而非新增");
  }));

  // 模擬學生嘗試刪除或清除紀錄 → 必須被 403 拒絕
  for (const forbiddenAction of ["delete_vote", "delete_post", "clear_class_case"]) {
    const r = await fetch(baseUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: forbiddenAction, classCode: "301", caseId })
    });
    assert.equal(r.status, 403, `${forbiddenAction} 必須拒絕學生請求`);
  }
  console.log("✅ 50 人全部完成修改更新且總筆數未膨脹（維持 301=28 / 302=22）；學生刪除／清除請求全數回傳 HTTP 403 攔截成功！");

  console.log("\n=== [Phase 4] 模擬伺服器重啟，驗證資料庫永久留存 ===");
  await new Promise((r) => server1.close(r));
  const kv2 = new PersistentKV(DB_FILE);
  const { server: server2, baseUrl: baseUrl2 } = await startWorkerServer(kv2);

  const check301 = await (await fetch(`${baseUrl2}/api/sync?class=301&case=${caseId}&topic=${caseId}`)).json();
  const check302 = await (await fetch(`${baseUrl2}/api/sync?class=302&case=${caseId}&topic=${caseId}`)).json();
  assert.equal(check301.votes.length, 28);
  assert.equal(check301.threadsPosts.length, 28);
  assert.ok(check301.threadsPosts.every((p) => p.edited === true && p.text.includes("修改更新")));
  assert.equal(check302.votes.length, 22);
  assert.equal(check302.threadsPosts.length, 22);
  await new Promise((r) => server2.close(r));
  fs.unlinkSync(DB_FILE);

  console.log("✅ 伺服器重啟後重新載入資料庫：301 班（28票＋28串文）與 302 班（22票＋22串文）100% 完整保留，0 筆遺失！");
}

runLoadTest().catch((err) => {
  console.error("❌ 壓力測試失敗：", err);
  process.exit(1);
});
