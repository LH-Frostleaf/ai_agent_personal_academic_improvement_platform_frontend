🎨 前端 Vue 3 项目（AI 学业诊断平台）


1️⃣ 安装依赖

项目依赖已写在 `package.json` 中，直接在终端执行：

npm install

如果网络慢，可以使用淘宝镜像：

npm install --registry=https://registry.npmmirror.com


2️⃣ 配置代理（可选）
如果需要对接后端 API，请检查 vite.config.js 中的代理配置，确保 target 指向你实际的后端地址（默认是 http://127.0.0.1:8000）。


3️⃣ 启动开发服务器

npm run dev

启动成功后，终端会显示本地访问地址（通常是 http://localhost:5173），在浏览器打开即可。


📦 主要依赖

Vue 3

Vite

Pinia（状态管理）

Vue Router（路由）

Element Plus（UI 组件库）

Axios（HTTP 请求）
