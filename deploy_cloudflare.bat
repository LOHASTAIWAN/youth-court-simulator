@echo off
chcp 65001 >nul
echo ========================================================
echo   長億高中國中部 少年法庭模擬審判 — Cloudflare 雲端資料庫部署
echo ========================================================
echo.
echo [1/3] 檢查 Cloudflare 登入狀態...
call npx wrangler whoami >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo 尚未登入 Cloudflare，正在開啟瀏覽器授權...
    call npx wrangler login
)
echo.
echo [2/3] 正在部署即時資料庫後端 (worker.js)...
call npx wrangler deploy
echo.
echo [3/3] 部署完成！請複製上方 https://youth-court-backend.xxxx.workers.dev 網址，
echo 登入網頁「教師模式」→「☁️ 雲端資料庫連線設定」貼上即可全班即時連線！
pause
