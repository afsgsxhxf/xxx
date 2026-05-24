# CET Peer Link — 一键部署 (Windows PowerShell)

Write-Host "=== CET Peer Link 一键部署 ===" -ForegroundColor Cyan

# 1. 检查 Node.js
try {
    & node --version *>$null
} catch {
    Write-Host "[ERROR] 未检测到 Node.js，请先安装 https://nodejs.org" -ForegroundColor Red
    exit 1
}

Write-Host "[1/5] 安装项目依赖..." -ForegroundColor Yellow
npm install

Write-Host "[2/5] 检查 .env 配置..." -ForegroundColor Yellow
if (-not (Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
    Write-Host "  >> 已创建 .env 文件，请编辑填入 Supabase 凭据后重新运行" -ForegroundColor Yellow
    Write-Host "  >> 需要填写: VITE_SUPABASE_URL 和 VITE_SUPABASE_ANON_KEY" -ForegroundColor Yellow
    exit 1
}

Write-Host "[3/5] 本地构建验证..." -ForegroundColor Yellow
npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] 构建失败，请检查报错信息" -ForegroundColor Red
    exit 1
}
Write-Host "  >> 构建成功" -ForegroundColor Green

Write-Host "[4/5] 安装 Vercel CLI..." -ForegroundColor Yellow
npm install -g vercel

Write-Host "[5/5] 部署到 Vercel..." -ForegroundColor Yellow
Write-Host "  首次部署需要在浏览器中登录 Vercel 账号" -ForegroundColor Gray

# 注入环境变量
vercel env add VITE_SUPABASE_URL production
vercel env add VITE_SUPABASE_ANON_KEY production

# 部署
vercel --prod

Write-Host "=== 部署完成 ===" -ForegroundColor Green