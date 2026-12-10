/* ==========================================================================
   長億高中國中部法庭模擬審判工作台 — 雲端即時同步設定檔
   支援 Firebase Realtime Database（免費 Spark 方案，300+ 人同時上線無百人連線上限）

   【啟用方式（二選一）】
   方式 A（最推薦，全校免設定自動連線）：
     將您在 Firebase Console 建立好的 Realtime Database 網址填入下方 firebaseUrl，
     例如："https://cyhs-youth-court-default-rtdb.asia-southeast1.firebasedatabase.app"
     存檔推送到 GitHub 後，全校 300 台平板開啟網頁即自動跨裝置即時同步！

   方式 B（課堂臨時切換）：
     老師登入教師模式後，點右上角「☁️ 雲端同步設定」貼上網址並複製平板同步連結（?fb=...）。
   ========================================================================== */

window.YOUTH_COURT_SYNC_CONFIG = {
  // 填入您的 Firebase Realtime Database 網址（結尾不需加斜線），留空時自動檢查本機設定或網址 ?fb= 參數
  firebaseUrl: "https://youth-court-simulator-default-rtdb.asia-southeast1.firebasedatabase.app",
  // 教室／學年度資料空間名稱（不同學年可更換此名稱以隔離舊紀錄）
  roomId: "cyhs-2026",
  // 輪詢版本號間隔（毫秒）：2500ms 兼顧即時性與 300 人超低流量
  pollIntervalMs: 2500,
  // 在線狀態心跳間隔（毫秒）
  presenceIntervalMs: 30000
};
