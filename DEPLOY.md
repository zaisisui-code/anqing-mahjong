# 安庆麻将 - Netlify 部署说明

## 部署架构

```
┌─────────────────┐         ┌─────────────────┐
│   Netlify       │  Socket │   Render/       │
│   (前端静态页)   │ ◄─────► │   Railway       │
│                 │   WSS   │   (后端服务器)   │
└─────────────────┘         └─────────────────┘
```

## 第一步：部署后端 (Render 推荐)

### 1. 访问 Render
访问 https://render.com 并登录（可用 GitHub 账号）

### 2. 创建 Web Service
1. 点击 **New +** → **Web Service**
2. 连接你的 GitHub 仓库
3. 配置：
   - **Name**: `anqing-mahjong-server` (自定义名称)
   - **Region**: Singapore (离中国最近)
   - **Branch**: main
   - **Root Directory**: `server`
   - **Runtime**: Node
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Instance Type**: Free

### 3. 部署
点击 **Create Web Service**，等待部署完成

### 4. 获取后端地址
部署成功后，Render 会给你一个地址，如：
```
https://anqing-mahjong-server.onrender.com
```

---

## 第二步：部署前端 (Netlify)

### 方法1: 通过 Git 仓库部署 (推荐)

1. 访问 https://app.netlify.com
2. 点击 **Add new site** → **Import an existing project**
3. 选择你的 Git 提供商 (GitHub/GitLab/Bitbucket)
4. 选择安庆麻将仓库
5. 配置构建设置：
   - **Base directory**: `client`
   - **Build command**: `npm run build`
   - **Publish directory**: `client/dist`

### 方法2: 手动拖拽部署

1. 本地构建：
```bash
cd client
npm install
npm run build
```

2. 访问 https://app.netlify.com/drop
3. 将 `client/dist` 文件夹拖拽到页面上

---

## 第三步：配置环境变量

在 Netlify 控制台配置后端地址：

1. 进入你的站点 → **Site settings**
2. 左侧菜单选择 **Environment variables**
3. 点击 **Add a variable**
4. 添加：
   - **Key**: `VUE_APP_SERVER_URL`
   - **Value**: `https://你的后端地址.onrender.com`
   - 例如：`https://anqing-mahjong-server.onrender.com`

5. 保存后，点击 **Deploys** → **Trigger deploy** → **Deploy site**

---

## 第四步：测试游戏

1. 打开 Netlify 分配的域名（如 `https://your-game.netlify.app`）
2. 输入昵称，创建房间
3. 分享链接给朋友，让他们加入房间
4. 4人准备后开始游戏！

---

## 常见问题

### Q: 无法连接服务器？
检查：
1. 后端是否正常运行（访问后端地址应显示 "Cannot GET /")
2. 环境变量 `VUE_APP_SERVER_URL` 是否正确设置
3. 后端地址必须是 HTTPS（Render 自动提供）

### Q: Socket 连接失败？
1. 确保后端支持 WebSocket
2. Render 免费版会在 15 分钟无活动后休眠，首次访问可能需要等待唤醒

### Q: 如何自定义域名？
1. Netlify → Domain settings → Add custom domain
2. 按提示配置 DNS

---

## 备选后端平台

### Railway
1. 访问 https://railway.app
2. New Project → Deploy from GitHub repo
3. 选择 server 目录
4. 自动部署

### Fly.io
```bash
fly launch
fly deploy
```

---

## 本地开发

```bash
# 终端1: 启动后端
cd server
npm install
npm start

# 终端2: 启动前端
cd client
npm install
npm run serve
```

前端开发服务器会自动代理到本地后端。
