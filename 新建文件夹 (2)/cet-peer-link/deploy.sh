# CET Peer Link — 一键部署

# 1. 先确保已安装 Node.js (>= 18)
node --version
npm --version

# 2. 安装依赖
npm install

# 3. 配置环境变量（将 .env.example 复制为 .env 并填入 Supabase 凭据）
echo "请先在 .env 文件中填入你的 Supabase 项目 URL 和 Anon Key"

# 4. 安装 Vercel CLI（如未安装）
npm install -g vercel

# 5. 部署到 Vercel（首次需登录）
vercel login
vercel --prod

# 执行以下命令将 Supabase 环境变量注入 Vercel
vercel env add VITE_SUPABASE_URL
vercel env add VITE_SUPABASE_ANON_KEY