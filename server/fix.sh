#!/bin/bash
echo "Fixing index.js..."
cat > src/index.js << 'EOF'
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

io.on('connection', (socket) => {
  console.log(`玩家连接: ${socket.id}`);

  socket.on('set-name', (data) => {
    console.log(`玩家 ${socket.id} 设置昵称: ${data.name}`);
    socket.playerName = data.name;
  });

  socket.on('get-room-list', () => {
    const roomList = roomManager.getRoomList();
    socket.emit('room-list', roomList);
  });

  socket.on('join-room', (data) => {
    roomManager.joinRoom(socket, data);
  });

  socket.on('create-room', (data) => {
    roomManager.createRoom(socket, data);
  });

  socket.on('leave-room', () => {
    roomManager.leaveRoom(socket);
  });

  socket.on('start-game', () => {
    roomManager.startGame(socket);
  });

  socket.on('discard-tile', (tile) => {
    roomManager.handleDiscard(socket, tile);
  });

  socket.on('action-response', (data) => {
    roomManager.handleAction(socket, data);
  });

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
EOF
echo "Fix completed!"
