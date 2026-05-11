const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const RoomManager = require('./game/RoomManager');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const roomManager = new RoomManager(io);

// Socket.io 连接处理
io.on('connection', (socket) => {
  console.log(`玩家连接: ${socket.id}`);

  // 设置昵称
  socket.on('set-name', (data) => {
    console.log(`玩家 ${socket.id} 设置昵称: ${data.name}`);
    socket.playerName = data.name;
  });

  // 获取房间列表
  socket.on('get-room-list', () => {
    const roomList = roomManager.getRoomList();
    socket.emit('room-list', roomList);
  });

  // 加入房间
  socket.on('join-room', (data) => {
    roomManager.joinRoom(socket, data);
  });

  // 创建房间
  socket.on('create-room', (data) => {
    roomManager.createRoom(socket, data);
  });

  // 离开房间
  socket.on('leave-room', () => {
    roomManager.leaveRoom(socket);
  });

  // 开始游戏
  socket.on('start-game', () => {
    roomManager.startGame(socket);
  });

  // 出牌
  socket.on('discard-tile', (tile) => {
    roomManager.handleDiscard(socket, tile);
  });

  // 吃碰杠胡响应
  socket.on('action-response', (data) => {
    roomManager.handleAction(socket, data);
  });

  // 断开连接
  socket.on('disconnect', () => {
    console.log(`玩家断开: ${socket.id}`);
    roomManager.leaveRoom(socket);
  });
});

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';

server.listen(PORT, HOST, () => {
  console.log(`安庆麻将服务器运行在 ${HOST}:${PORT}`);
});