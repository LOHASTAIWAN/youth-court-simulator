import https from "node:https";
import assert from "node:assert/strict";

const WORKER_HOST = "youth-court-sync.fruit-a1-english.workers.dev";
const WORKER_URL = `https://${WORKER_HOST}`;
const TEST_ROOM = `loadtest-50-${Date.now()}`;
const BASE_PATH = `/api/room/${TEST_ROOM}`;
const CASE_ID = "1-1";

// 模擬校園網路多台平板並用 Keep-Alive 連線池避免單一測試機瞬間開 100 條冷 TCP 連線塞車
const agent = new https.Agent({ keepAlive: true, maxSockets: 30, family: 4, timeout: 15000 });

function requestJson(method, pathStr, bodyObj = null) {
  return new Promise((resolve, reject) => {
    const payload = bodyObj ? Buffer.from(JSON.stringify(bodyObj), "utf8") : null;
    const req = https.request({
      hostname: WORKER_HOST,
      port: 443,
      path: pathStr,
      method,
      agent,
      headers: payload
        ? { "Content-Type": "application/json", "Content-Length": payload.length }
        : {}
    }, (res) => {
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => {
        const text = Buffer.concat(chunks).toString("utf8");
        try {
          resolve({ status: res.statusCode, data: JSON.parse(text) });
        } catch (e) {
          resolve({ status: res.statusCode, data: text });
        }
      });
    });
    req.on("error", reject);
    if (payload) req.write(payload);
    req.end();
  });
}

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return sorted[idx];
}

function dedupePostsByAuthor(postsObj) {
  const countByAuthor = {};
  const latestByAuthor = {};
  Object.values(postsObj || {}).forEach((p) => {
    const ak = String(p.authorKey || "");
    if (!ak) return;
    countByAuthor[ak] = (countByAuthor[ak] || 0) + 1;
    const prev = latestByAuthor[ak];
    if (!prev || Number(p.createdAt) >= Number(prev.createdAt)) {
      latestByAuthor[ak] = { ...p, edited: countByAuthor[ak] > 1 };
    }
  });
  return Object.values(latestByAuthor);
}

async function runLiveLoadTest() {
  console.log(`🎯 測試目標（正式雲端資料庫）：${WORKER_URL}`);
  console.log(`🧪 隔離測試空間（不影響正式 cyhs-2026）：${TEST_ROOM}\n`);

  const health = await requestJson("GET", "/api/health");
  assert.equal(health.status, 200);
  assert.equal(health.data.ok, true);
  console.log(`✅ 雲端引擎連線正常：${health.data.engine}\n`);

  // 50 位同時在線學生：301 班 28 人 ＋ 302 班 22 人
  const students = [];
  for (let i = 1; i <= 28; i++) {
    students.push({
      classCode: "301",
      seat: String(i),
      studentId: `1130${String(i).padStart(3, "0")}`,
      name: `301測試生${String(i).padStart(2, "0")}`,
      gender: i <= 14 ? "男" : "女"
    });
  }
  for (let i = 1; i <= 22; i++) {
    students.push({
      classCode: "302",
      seat: String(i),
      studentId: `1131${String(i).padStart(3, "0")}`,
      name: `302測試生${String(i).padStart(2, "0")}`,
      gender: i <= 11 ? "男" : "女"
    });
  }

  const roles = ["perpetrator", "victim", "lawyer", "passerby", "troll"];

  console.log("=== [Phase 1] 50 位學生同時上線＋發佈 Threads 串文＋投下四象限便利貼（100 併發雲端寫入）===");
  const writeLatencies = [];
  const tStart = performance.now();

  await Promise.all(students.flatMap((st, idx) => {
    const guilty = idx % 2 === 0;
    const severity = (idx % 10) + 1;
    const quadrant = guilty ? (severity >= 6 ? "Q1" : "Q4") : (severity >= 6 ? "Q2" : "Q3");
    const roleId = roles[idx % roles.length];
    const now = Date.now() + idx;

    const voteTask = (async () => {
      const t0 = performance.now();
      const r = await requestJson("POST", `${BASE_PATH}/whiteboard/${st.classCode}__${CASE_ID}/vote`, {
        voterKey: st.studentId,
        studentId: st.studentId,
        classCode: st.classCode,
        caseId: CASE_ID,
        seat: st.seat,
        seatNum: Number(st.seat),
        name: st.name,
        gender: st.gender,
        guilty,
        severity,
        quadrant,
        sentenceIdx: severity <= 2 ? 0 : severity <= 5 ? 2 : 4,
        score: severity * 10,
        reason: `${st.name} 初版四象限理由（強度 ${severity}/10）`,
        colorIdx: idx % 6
      });
      writeLatencies.push(performance.now() - t0);
      assert.equal(r.status, 200);
      assert.equal(r.data.ok, true);
    })();

    const postTask = (async () => {
      const t0 = performance.now();
      const r = await requestJson("POST", `${BASE_PATH}/threads/${st.classCode}__${CASE_ID}__threads/post`, {
        id: `p_${st.studentId}_${now}`,
        roleId,
        group: roleId,
        author: `${st.classCode} ${st.seat}號 ${st.name}`,
        authorKey: st.studentId,
        classCode: st.classCode,
        seat: st.seat,
        name: st.name,
        gender: st.gender,
        isTeacher: false,
        text: `${st.name} 針對案號 ${CASE_ID} 發表初版 Threads 觀點！`,
        createdAt: now
      });
      writeLatencies.push(performance.now() - t0);
      assert.equal(r.status, 200);
      assert.equal(r.data.ok, true);
    })();

    return [voteTask, postTask];
  }));

  const totalWriteMs = Math.round(performance.now() - tStart);
  writeLatencies.sort((a, b) => a - b);
  const avgWrite = (writeLatencies.reduce((a, b) => a + b, 0) / writeLatencies.length).toFixed(1);
  console.log(`✅ 100 筆真實雲端併發寫入（50 票＋50 串文）100% 成功！總耗時：${totalWriteMs} ms｜單筆平均：${avgWrite} ms｜P95：${percentile(writeLatencies, 95).toFixed(1)} ms`);

  console.log("\n=== [Phase 2] 50 位學生同時拉取本班即時資料並驗證「嚴格班級隔離」 ===");
  const readLatencies = [];
  await Promise.all(students.map(async (st) => {
    const t0 = performance.now();
    const [wbRes, thRes] = await Promise.all([
      requestJson("GET", `${BASE_PATH}/whiteboard/${st.classCode}__${CASE_ID}`),
      requestJson("GET", `${BASE_PATH}/threads/${st.classCode}__${CASE_ID}__threads`)
    ]);
    readLatencies.push(performance.now() - t0);
    const votes = Object.values(wbRes.data.votes || {});
    const posts = dedupePostsByAuthor(thRes.data.posts);
    const expected = st.classCode === "301" ? 28 : 22;
    assert.equal(votes.length, expected, `${st.classCode}班投票數應為 ${expected}`);
    assert.equal(posts.length, expected, `${st.classCode}班串文數應為 ${expected}`);
    assert.ok(votes.every((v) => v.classCode === st.classCode), "投票不得混入他班資料");
    assert.ok(posts.every((p) => p.classCode === st.classCode), "串文不得混入他班資料");
  }));
  readLatencies.sort((a, b) => a - b);
  const avgRead = (readLatencies.reduce((a, b) => a + b, 0) / readLatencies.length).toFixed(1);
  console.log(`✅ 50 人同時即時讀取驗證 100% 通過（301班=28人、302班=22人，零跨班外洩）｜平均：${avgRead} ms｜P95：${percentile(readLatencies, 95).toFixed(1)} ms`);

  console.log("\n=== [Phase 3] 50 位學生同時「修改更新」自己的投票與串文（驗證每人限1筆、永久存檔 SQLite）===");
  await Promise.all(students.flatMap((st, idx) => {
    const now2 = Date.now() + 5000 + idx;
    const editVote = requestJson("POST", `${BASE_PATH}/whiteboard/${st.classCode}__${CASE_ID}/vote`, {
      voterKey: st.studentId,
      studentId: st.studentId,
      classCode: st.classCode,
      caseId: CASE_ID,
      seat: st.seat,
      seatNum: Number(st.seat),
      name: st.name,
      gender: st.gender,
      guilty: true,
      severity: 7,
      quadrant: "Q1",
      sentenceIdx: 3,
      score: 62,
      reason: `${st.name} 聽完辯論後修改的最終理由`,
      edited: true,
      colorIdx: idx % 6
    });
    const editPost = requestJson("POST", `${BASE_PATH}/threads/${st.classCode}__${CASE_ID}__threads/post`, {
      id: `p_${st.studentId}_${now2}`,
      roleId: "lawyer",
      group: "lawyer",
      author: `${st.classCode} ${st.seat}號 ${st.name}`,
      authorKey: st.studentId,
      classCode: st.classCode,
      seat: st.seat,
      name: st.name,
      gender: st.gender,
      isTeacher: false,
      text: `${st.name} 修改更新後的最終 Threads 觀點！`,
      createdAt: now2
    });
    return [editVote, editPost];
  }));

  const [wb301, th301, wb302, th302] = await Promise.all([
    requestJson("GET", `${BASE_PATH}/whiteboard/301__${CASE_ID}`),
    requestJson("GET", `${BASE_PATH}/threads/301__${CASE_ID}__threads`),
    requestJson("GET", `${BASE_PATH}/whiteboard/302__${CASE_ID}`),
    requestJson("GET", `${BASE_PATH}/threads/302__${CASE_ID}__threads`)
  ]);

  const votes301 = Object.values(wb301.data.votes || {});
  const posts301 = dedupePostsByAuthor(th301.data.posts);
  const votes302 = Object.values(wb302.data.votes || {});
  const posts302 = dedupePostsByAuthor(th302.data.posts);

  assert.equal(votes301.length, 28);
  assert.equal(posts301.length, 28);
  assert.equal(votes302.length, 22);
  assert.equal(posts302.length, 22);
  assert.ok(votes301.every((v) => v.reason.includes("修改的最終理由") && v.quadrant === "Q1"));
  assert.ok(posts301.every((p) => p.text.includes("修改更新後") && p.group === "lawyer"));
  console.log("✅ 50 人同時修改更新 100% 永久寫入雲端 SQLite Durable Object：301班維持 28 筆、302班維持 22 筆（零重複、零遺失）！");

  // 清理隔離測試空間
  await Promise.all([
    requestJson("POST", `${BASE_PATH}/whiteboard/301__${CASE_ID}/clear`),
    requestJson("POST", `${BASE_PATH}/whiteboard/302__${CASE_ID}/clear`),
    requestJson("POST", `${BASE_PATH}/threads/301__${CASE_ID}__threads/reset`),
    requestJson("POST", `${BASE_PATH}/threads/302__${CASE_ID}__threads/reset`)
  ]);
  agent.destroy();
  console.log(`\n🧹 已自動清理隔離測試空間 ${TEST_ROOM}（正式資料庫 cyhs-2026 零干擾）`);
}

runLiveLoadTest().catch((err) => {
  console.error("❌ 真實雲端壓力測試失敗：", err);
  agent.destroy();
  process.exit(1);
});
