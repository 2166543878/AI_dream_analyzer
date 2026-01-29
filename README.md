# AI 梦境记录与解析器

一款集神秘学、心理学与创意写作为一体的单页 Web 应用，帮助用户记录、解析梦境并创造性地探索潜意识世界。

## 功能特性

### 核心功能
- ✨ **梦境记录** - 支持文字和语音双输入���式
- 🤖 **AI 解析** - 基于硅基流动平台的 AI 模型进行梦境解析
  - 象征意义解读
  - 情绪分析
  - 创意故事改编
  - 诗歌创作
- 🎨 **梦境可视化** - AI 生成梦境主题图像
- 📅 **时间轴浏览** - 按时间顺序查看所有梦境记录
- 🔒 **数据加密** - 使用 AES-GCM 加密保护隐私
- 💾 **本地存储** - 所有数据存储在本地 IndexedDB

### 技术特性
- 纯前端实现，无需后端服务器
- 响应式���计，支持移动端和桌面端
- 离线存储，数据永不丢失
- 现代化 UI，流畅的用户体验

## 技术栈

- **前端框架**: Vue 3 + Composition API + TypeScript
- **构建工具**: Vite
- **状态管理**: Pinia
- **UI 组件库**: Element Plus
- **路由**: Vue Router 4
- **数据存储**: IndexedDB (localforage)
- **AI 服务**: 硅基流动平台
  - 对话模型: Qwen/Qwen2.5-7B-Instruct
  - 图像生成: stabilityai/stable-diffusion-3-5-large

## 快速开始

### 前置要求
- Node.js >= 16
- npm 或 yarn

### ��装步骤

1. 进入项目目录
```bash
cd dream-analyzer
```

2. 安装依赖
```bash
npm install
```

3. 配置 API 密钥（推荐）
```bash
# 复制环境变量模板
cp .env.example .env

# 编辑 .env 文件，填入您的 API 密钥
# VITE_SILICONFLOW_API_KEY=your_api_key_here
```

**获取 API 密钥**：
- 访问 [硅基流动平台](https://cloud.siliconflow.cn)
- 注册并登录账号
- 在控制台中创建 API 密钥
- 将密钥填入 `.env` 文件

**注意**：您也可以在应用的"设置"页面中手动输入 API 密钥，但使用 `.env` 文件更方便管理。

4. 启动开发服务器
```bash
npm run dev
```

5. 在浏览器中打开 `http://localhost:5173`

### 构建生产版本
```bash
npm run build
```

构建后的文件将在 `dist` 目录中，可以部署到任何静态托管服务。

## 使用指南

### 首次使用

1. **设置主密码**
   - 首次打开应用时，系统会要求设置主密码
   - 主密码用于加密存储您的梦境数据
   - 请务必记住密码，忘记密码将无法恢复数据

2. **配置 API 密钥**

   **方式一：使用 .env 文件（推荐）**
   - 复制 `.env.example` 为 `.env`
   - 在 `.env` 文件中设置 `VITE_SILICONFLOW_API_KEY=your_api_key_here`
   - 在 [硅基流动平台](https://cloud.siliconflow.cn) 注册并获取 API 密钥

   **方式二：在应用中配置**
   - 进入"设置"页面
   - 在 [硅基流动平台](https://cloud.siliconflow.cn) 注册并获取 API 密钥
   - 将 API 密钥粘贴到设置页面并保存
   - 点击"测试连接"验证密钥是否有效

### ���录梦境

1. 点击"记录梦境"进入记录页面
2. 输入梦境内容（支持文字输入或语音输入）
3. 选择梦境发生的日期和时间
4. 选择情绪标签（最多3个）
5. 设置清晰度评分（1-5星）
6. 标记是否为重复梦境
7. 添加主题标签
8. 点击"保存梦境"

### 语音输入

1. 在记录页面点击"开始录音"按钮
2. 允许浏览器访问麦克风
3. 开始描述您的梦境
4. 点击"停止录音"结束录制
5. 语音会自动转换为文字，您可以继续编辑

**注意**: 语音识别功能需要 HTTPS 环境或 localhost，且仅支持部分浏览器（Chrome、Edge 等）

### 解析梦境

1. 在时间轴或首页点击梦境卡片进入详情页
2. 点击"开始解析"按钮
3. AI 将从多个维度解析您的梦境

### 生成梦境图像

1. 在梦境详情页点击"生成图像"按钮
2. AI 将根据梦境内容生成视觉化图像
3. 图像生成可能需要 30-60 秒

## 数据安全

- 所有梦境数据使用 AES-GCM 加密算法加密
- 密钥通过 PBKDF2 从主密码派生
- 数据仅存储在本地浏览器中，不会上传到任何服务器
- API 密钥存储在本地，仅用于调用 AI 服务

## 浏览器兼容性

- Chrome/Edge >= 90
- Firefox >= 88
- Safari >= 14

**语音识别功能**仅支持:
- Chrome/Edge (推荐)
- Safari (部分支持)

## 常见问题

### Q: 忘记主密码怎么办？
A: 很遗憾，如果忘记主密码，将无法解密已存储的数据。您可以在设置中清除所有数据并重新开始。

### Q: API 调用失败怎么办？
A: 请检查：
1. API 密钥是否正确
2. 网络连接是否正常
3. API 配额是否充足

### Q: 语音识别不工作？
A: 请确保：
1. 使用支持的浏览器（Chrome/Edge）
2. 在 HTTPS 环境或 localhost 下运行
3. 已授予麦克风权限

## 部署

### 部署到 Vercel
```bash
npm run build
vercel --prod
```

### 部署到 Netlify
```bash
npm run build
netlify deploy --prod --dir=dist
```

### 部署到 GitHub Pages
```bash
npm run build
# 将 dist 目录内容推送到 gh-pages 分支
```

## 许可证

MIT License

---

**享受探索梦境的旅程！** ✨🌙
