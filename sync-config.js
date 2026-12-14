/* ==========================================================================
   長億高中國中部法庭模擬審判工作台 — Cloudflare 雲端即時同步設定檔
   後端引擎：Cloudflare Workers + SQLite Durable Objects + WebSocket Hibernation
   端點網址：https://youth-court-sync.fruit-a1-english.workers.dev
   - 全校 300+ 台平板開啟網頁即自動跨裝置毫秒級即時同步，免任何額外設定
   ========================================================================== */

window.YOUTH_COURT_SYNC_CONFIG = {
  // 預設已接通長億高中國中部專用 Cloudflare Worker（WebSocket + SQLite Durable Objects）
  workerUrl: "https://youth-court-sync.fruit-a1-english.workers.dev",
  // 教室／學年度資料空間代碼（不同學年可更換此代碼以隔離舊紀錄）
  roomId: "cyhs-2026",
  // WebSocket 斷線備援輪詢間隔（毫秒）；WebSocket 連線正常時為「完全零 HTTP 輪詢」即時推播
  fallbackPollMs: 20000,
  // 課程設定快取存活時間（毫秒，5 分鐘內不重複請求 /course-config）
  configTtlMs: 300000,
  // 無操作閒置自動休眠時間（毫秒，15 分鐘無操作自動暫停背景連線）
  idlePauseMs: 900000
};
