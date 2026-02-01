# 你画我猜 · AI 版

一个轻量的在线你画我猜游戏：用户在画布涂鸦，后端调用阿里云 DashScope 兼容模式接口（无 SDK）让 Qwen-VL 模型给出猜测。

## 功能
- 画布支持触控/鼠标绘制、调整颜色与笔刷粗细
- 一键清空画布
- 后端调用 Qwen-VL 进行图像理解并返回一句话猜测

## 本地运行
1. 安装依赖
   ```bash
   npm install
   ```
2. 创建环境变量文件
   ```bash
   cp .env.example .env.local
   ```
3. 启动开发服务器
   ```bash
   npm run dev
   ```

## 环境变量
- `DASHSCOPE_API_KEY`：DashScope API Key
- `DASHSCOPE_BASE_URL`：兼容模式 Base URL，默认示例为美国区域
- `QWEN_VL_MODEL`：视觉模型名称（默认 `qwen3-vl-plus`）

常见区域 Base URL：
- 美国：`https://dashscope-us.aliyuncs.com/compatible-mode/v1`
- 新加坡：`https://dashscope-intl.aliyuncs.com/compatible-mode/v1`
- 北京：`https://dashscope.aliyuncs.com/compatible-mode/v1`

## 后端接口
`POST /api/guess`

请求体：
```json
{
  "imageDataUrl": "data:image/jpeg;base64,..."
}
```

服务端会将 `imageDataUrl` 作为 `image_url` 发送给 DashScope 兼容模式 `chat/completions` 接口，并返回 AI 猜测结果。

## 说明
- 如果画布过大导致 `imageDataUrl` 过长，请减小画布或降低笔刷面积。
- 如需更高识别率，可切换模型或提高分辨率。
