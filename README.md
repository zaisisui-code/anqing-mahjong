# 安庆麻将网页游戏

多人在线安庆麻将网页游戏，完整实现安庆麻将规则。

## 技术栈

### 后端
- Node.js
- Express
- Socket.io

### 前端
- Vue.js 3
- Pinia (状态管理)
- Socket.io-client

## 游戏规则

### 基本规则
- 牌数: 136张（万条筒1-9各4张、东南西北各4张、中发白各4张）
- 玩法: 可碰、可吃、可杠、可自摸、可点炮

### 特殊牌型
- 单吊、门清、十三烂、碰碰胡、七小对
- 七星归位、无花果、抢杠胡、杠开
- 清一色、混一色、一条龙、全幺、豪华七对

### 算分规则
公式: 底分 + (胡分 + 杠分) × 花数

#### 杠分
- 直杠: 2花
- 续杠: 2花
- 暗杠: 3花
- 明风杠: 3花
- 暗风杠: 4花
- 风刻: 1花

#### 胡分
- 夹胡、对倒: 2花
- 边胡、单吊: 2花
- 抢杠胡: +3花
- 无花果: +5花
- 天胡: +10花
- 门清: +2花
- 十三烂: +5花
- 七星归位: +10花
- 七小对: 点炮+5，自摸+10
- 碰碰胡: 点炮+5，自摸+10
- 单吊胡: 点炮+5，自摸+10
- 清一色: 点炮+5，自摸+10
- 杠上开花: +2花，再杠+4花
- 混一色、一条龙: +3花
- 全幺: 自摸+5
- 豪华七对: 点炮+10，自摸+20

#### 正反包
- 三口: 吃三口顺+5花，反+10花；碰三口顺+10花，反+20花
- 四口: 吃四口顺+10花，反+20花；碰四口顺+20花，反+40花

## 项目结构

```
安庆麻将/
├── server/                    # 后端
│   ├── src/
│   │   ├── game/
│   │   │   ├── TileManager.js      # 牌管理
│   │   │   ├── Player.js           # 玩家类
│   │   │   ├── WinChecker.js       # 胡牌判断
│   │   │   ├── ScoreCalculator.js  # 算分逻辑
│   │   │   ├── MahjongGame.js      # 游戏主逻辑
│   │   │   └── RoomManager.js      # 房间管理
│   │   ├── index.js           # 入口文件
│   └── package.json
│
└── client/                    # 前端
    ├── src/
    │   ├── components/       # Vue组件
    │   ├── views/            # 页面
    │   ├── stores/           # 状态管理
    │   ├── socket/           # Socket连接
    │   ├── router/           # 路由
    │   ├── App.vue
    │   └── main.js
    └── package.json
```

## 安装运行

### 本地开发

#### 后端启动

```bash
cd server
npm install
npm start
```

后端运行在 http://localhost:3000

#### 前端启动

```bash
cd client
npm install
npm run serve
```

前端运行在 http://localhost:8080

---

## 在线部署

### 前端部署 (Netlify)

**详细部署说明请查看 [DEPLOY.md](DEPLOY.md)**

#### 快速步骤：

1. 将项目推送到 GitHub
2. 在 Netlify 导入仓库
3. 构建设置：
   - Build command: `npm run build`
   - Publish directory: `client/dist`

#### 配置后端地址：

在 Netlify 控制台设置环境变量：
- Key: `VITE_SERVER_URL`
- Value: `https://your-backend-url.com` (后端实际URL)

---

### 后端部署 (Render/Railway)

**推荐使用 Render (免费)**

1. 访问 https://render.com
2. 创建 New Web Service
3. 连接 GitHub 仓库
4. 配置：
   - Runtime: Node
   - Build Command: `cd server && npm install`
   - Start Command: `cd server && npm start`

## 使用说明

1. 打开前端页面，输入昵称
2. 创建房间或加入现有房间
3. 等4人加入后，点击"准备"
5. 开始游戏！

## 功能特性

- ✅ 多人在线联机
- ✅ 完整安庆麻将规则
- ✅ 实时同步游戏状态
- ✅ 自动胡牌检测
- ✅ 完整算分系统
- ✅ 吃碰杠胡操作
- ✅ 正反包计算
- ✅ 精美UI界面

## 开发说明

### Socket事件

#### 客户端发送
- `set-name` - 设置昵称
- `create-room` - 创建房间
- `join-room` - 加入房间
- `leave-room` - 离开房间
- `start-game` - 准备/开始游戏
- `discard-tile` - 出牌
- `action-response` - 吃碰杠胡响应

#### 服务端发送
- `room-created` - 房间创建成功
- `room-joined` - 加入房间成功
- `room-list` - 房间列表
- `game-started` - 游戏开始
- `your-state` - 玩家自己的状态（包含手牌）
- `draw-tile` - 摸牌
- `tile-discarded` - 有人出牌
- `action-request` - 请求操作
- `action-result` - 操作结果
- `game-over` - 游戏结束
- `player-joined` - 有玩家加入
- `player-left` - 有玩家离开

## License

MIT