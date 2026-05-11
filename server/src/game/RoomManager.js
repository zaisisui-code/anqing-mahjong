/**
 * 房间管理器
 * 管理多个游戏房间
 */

const { MahjongGame, GAME_STATE } = require('./game/MahjongGame');

class RoomManager {
  constructor(io) {
    this.io = io;
    this.rooms = new Map(); // roomId -> MahjongGame
    this.playerRooms = new Map(); // socketId -> roomId
    this.roomIdCounter = 0;
  }

  /**
   * 创建房间
   */
  createRoom(socket, data) {
    const roomId = `room_${++this.roomIdCounter}`;
    const game = new MahjongGame(roomId);
    game.addPlayer(socket.id, data.name || `玩家${this.roomIdCounter}`);

    this.rooms.set(roomId, game);
    this.playerRooms.set(socket.id, roomId);
    socket.join(roomId);

    socket.emit('room-created', {
      roomId,
      position: 0,
      gameState: game.getGameState()
    });

    this.broadcastRoomList();
    return roomId;
  }

  /**
   * 加入房间
   */
  joinRoom(socket, data) {
    const { roomId, name } = data;
    const game = this.rooms.get(roomId);

    if (!game) {
      socket.emit('error', { message: '房间不存在' });
      return;
    }

    if (game.players.length >= 4) {
      socket.emit('error', { message: '房间已满' });
      return;
    }

    const position = game.addPlayer(socket.id, name || `玩家${game.players.length}`);
    if (!position) {
      socket.emit('error', { message: '无法加入房间' });
      return;
    }

    this.playerRooms.set(socket.id, roomId);
    socket.join(roomId);

    socket.emit('room-joined', {
      roomId,
      position: position.position,
      gameState: game.getGameState()
    });

    // 广播给房间内所有人
    this.io.to(roomId).emit('player-joined', {
      player: position.getState(),
      gameState: game.getGameState()
    });

    if (game.state === GAME_STATE.READY) {
      this.io.to(roomId).emit('room-ready', { message: '房间已满，等待准备' });
    }

    this.broadcastRoomList();
  }

  /**
   * 离开房间
   */
  leaveRoom(socket) {
    const roomId = this.playerRooms.get(socket.id);
    if (!roomId) return;

    const game = this.rooms.get(roomId);
    if (game) {
      const player = game.players.find(p => p.id === socket.id);
      game.removePlayer(socket.id);

      this.io.to(roomId).emit('player-left', {
        playerId: socket.id,
        gameState: game.getGameState()
      });

      // 如果房间空了，删除房间
      if (game.players.length === 0) {
        this.rooms.delete(roomId);
      }
    }

    this.playerRooms.delete(socket.id);
    socket.leave(roomId);
    this.broadcastRoomList();
  }

  /**
   * 开始游戏
   */
  startGame(socket) {
    const roomId = this.playerRooms.get(socket.id);
    if (!roomId) return;

    const game = this.rooms.get(roomId);
    if (!game) return;

    game.setPlayerReady(socket.id);

    // 检查是否所有人都准备好了
    if (game.state === GAME_STATE.PLAYING) {
      // 游戏已开始，广播初始状态
      const gameState = game.getGameState();
      this.io.to(roomId).emit('game-started', gameState);

      // 给每个玩家发送完整状态（包含自己的手牌）
      for (let player of game.players) {
        this.io.to(player.id).emit('your-state', game.getPlayerFullState(player.id));
      }
    }
  }

  /**
   * 处理出牌
   */
  handleDiscard(socket, tile) {
    const roomId = this.playerRooms.get(socket.id);
    if (!roomId) return;

    const game = this.rooms.get(roomId);
    if (!game) return;

    const playerIndex = game.players.findIndex(p => p.id === socket.id);
    const result = game.discardTile(playerIndex, tile.id);

    if (!result) {
      socket.emit('error', { message: '出牌失败' });
      return;
    }

    // 广播出牌信息
    this.io.to(roomId).emit('tile-discarded', {
      playerId: socket.id,
      playerIndex,
      tile: { type: tile.type, value: tile.value },
      gameState: game.getGameState()
    });

    // 如果有待处理的动作，通知相关玩家
    if (result.pendingActions) {
      for (let [index, actions] of Object.entries(result.pendingActions)) {
        const player = game.players[index];
        this.io.to(player.id).emit('action-request', {
          actions,
          tile: result.tile,
          timeout: result.waitTimeout
        });
      }
    } else {
      // 通知下一个玩家摸牌
      const nextPlayer = game.players[game.currentPlayerIndex];
      const drawResult = game.drawTile(game.currentPlayerIndex);
      this.io.to(nextPlayer.id).emit('draw-tile', drawResult);
    }
  }

  /**
   * 处理玩家动作（吃碰杠胡）
   */
  handleAction(socket, data) {
    const roomId = this.playerRooms.get(socket.id);
    if (!roomId) return;

    const game = this.rooms.get(roomId);
    if (!game) return;

    const playerIndex = game.players.findIndex(p => p.id === socket.id);
    const result = game.handleAction(playerIndex, data.action, data);

    if (!result) {
      socket.emit('error', { message: '动作失败' });
      return;
    }

    // 广播动作结果
    this.io.to(roomId).emit('action-result', {
      playerId: socket.id,
      playerIndex,
      ...result,
      gameState: game.getGameState()
    });

    // 处理胡牌
    if (result.type === 'win') {
      this.io.to(roomId).emit('game-over', result);
      return;
    }

    // 处理黄庄
    if (result.type === 'huangzhuang') {
      this.io.to(roomId).emit('game-over', result);
      return;
    }

    // 如果是吃碰杠，通知该玩家继续出牌
    if (result.type === 'chi' || result.type === 'peng') {
      const player = game.players[game.currentPlayerIndex];
      this.io.to(player.id).emit('your-turn', {
        gameState: game.getGameState(),
        myState: player.getFullState()
      });
    }

    // 如果是杠，通知摸牌
    if (result.type === 'gang' && result.drawnTile) {
      const player = game.players[game.currentPlayerIndex];
      this.io.to(player.id).emit('draw-tile', {
        tile: result.drawnTile,
        canGang: result.canGang,
        gameState: game.getGameState()
      });
    }
  }

  /**
   * 广播房间列表
   */
  broadcastRoomList() {
    const roomList = [];
    for (let [roomId, game] of this.rooms) {
      roomList.push({
        roomId,
        playerCount: game.players.length,
        state: game.state
      });
    }
    this.io.emit('room-list', roomList);
  }

  /**
   * 获取房间列表
   */
  getRoomList() {
    const roomList = [];
    for (let [roomId, game] of this.rooms) {
      roomList.push({
        roomId,
        playerCount: game.players.length,
        state: game.state,
        players: game.players.map(p => ({ id: p.id, name: p.name }))
      });
    }
    return roomList;
  }
}

module.exports = RoomManager;