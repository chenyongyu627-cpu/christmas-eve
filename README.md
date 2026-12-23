# Christmas Eve · Hand Magic

手机端 3D 圣诞树手势互动网页。

## 交互
- 开场：红苹果从上方蹦跳落下，随后淡出，粒子圣诞树显现。
- 张开手掌（Open_Palm）：圣诞树聚合并闪耀。
- 握拳（Closed_Fist）：粒子向外扩散并连续绽放金色烟花。

## 在线运行
推荐使用支持 Vite 的在线开发环境（例如 Replit）。
1. 创建一个 Node.js / Vite 项目，或导入本项目 ZIP。
2. 安装依赖：`npm install`
3. 启动：`npm run dev -- --host 0.0.0.0`
4. 使用平台提供的 Preview / Webview 打开。
5. 最终部署到 HTTPS 网站后，在手机 Edge 中打开并允许摄像头权限。

## 构建
`npm run build`

## 注意
- 摄像头需要 HTTPS 或 localhost 安全上下文。
- 首次启动需要下载 MediaPipe WASM 和模型文件，因此需要网络。
- 摄像头视频只在浏览器本地用于手势识别，不会被本项目上传。
- 为照顾手机性能，粒子数量和渲染像素比已作适度限制。
