/**
 * 安庆麻将游戏主逻辑
 */

const { TileManager } = require('./TileManager');
const Player = require('./Player');
const WinChecker = require('./WinChecker');
const ScoreCalculator = require('./ScoreCalculator');

// 游戏状态
const GAME_STATE = {
  WAITING: 'waiting',     // 等待玩家
  READY: 'ready',         // 准备开始
  PLAYING: 'playing',     // 游戏进行中
  WAIT_ACTION: 'wait_action', // 等待吃碰杠胡响应
  GAME_OVER: 'game_over'  // 游戏结束
};

// 游戏动作
const GAME_ACTION = {
  CHI: 'chi',
  PENG: 'peng',
  GANG: 'gang',
  WIN: 'win',
  PASS: 'pass'
};

class MahjongGame {
  constructor(roomId) {
    this.roomId = roomId;
    this.players = [];       // 玩家列表（按座位顺序）
    this.tileManager = new TileManager();
    this.winChecker = new WinChecker();
    this.scoreCalculator = new ScoreCalculator();

    this.state = GAME_STATE.WAITING;
    this.currentPlayerIndex = 0;  // 当前行动玩家
    this.bankerIndex = 0;         // 庄家
    this.roundCount = 0;          // 当前回合数

    this.lastDiscardedTile = null;  // 最后打出的牌
    this.lastDiscarder = null;      // 最后出牌的玩家
    this.pendingActions = {};       // 待处理的动作请求
    this.gangPending = false;       // 杠上等待状态

    this.gameHistory = [];         // 游戏历史记录
  }

  /**
   * 添加玩家
   */
  addPlayer(socketId, name) {
    if (this.players.length >= 4) {
      return null;
    }

    const position = this.players.length;
    const player = new Player(socketId, name, position);
    this.players.push(player);

    if (this.players.length === 4) {
      this.state = GAME_STATE.READY;
    }

    return player;
  }

  /**
   * 移除玩家
   */
  removePlayer(socketId) {
    const index = this.players.findIndex(p => p.id === socketId);
    if (index !== -1) {
      this.players.splice(index, 1);
      this.state = GAME_STATE.WAITING;
    }
  }

  /**
   * 设置玩家准备状态
   */
  setPlayerReady(socketId) {
    const player = this.players.find(p => p.id === socketId);
    if (player) {
      player.isReady = true;
    }

    // 检查是否所有人都准备好了
    if (this.players.length === 4 && this.players.every(p => p.isReady)) {
      this.startGame();
    }
  }

  /**
   * 开始游戏
   */
  startGame() {
    // 初始化牌
    this.tileManager.initTiles();
    this.tileManager.shuffle();

    // 重置所有玩家状态
    for (let player of this.players) {
      player.reset();
    }

    // 发牌
    const hands = this.tileManager.deal(4);
    for (let i = 0; i < 4; i++) {
      for (let tile of hands[i]) {
        this.players[i].addTile(tile);
      }
    }

    // 设置庄家
    this.bankerIndex = this.roundCount % 4;
    this.players[this.bankerIndex].isBanker = true;
    this.currentPlayerIndex = this.bankerIndex;

    // 庄家摸第14张牌
    const firstTile = this.tileManager.drawTile();
    this.players[this.bankerIndex].drawTile(firstTile);

    this.state = GAME_STATE.PLAYING;

    // 检查天胡
    const banker = this.players[this.bankerIndex];
    const winResult = this.winChecker.checkWin(banker.tiles, {
      drawnTile: banker.drawnTile,
      isSelfDraw: true,
      melds: banker.melds
    });

    if (winResult) {
      winResult.type = '天胡';
      return this.handleWin(this.bankerIndex, null, winResult);
    }

    return this.getGameState();
  }

  /**
   * 摸牌
   */
  drawTile(playerIndex) {
    if (this.state !== GAME_STATE.PLAYING) return null;
    if (playerIndex !== this.currentPlayerIndex) return null;

    const player = this.players[playerIndex];

    // 检查牌堆是否还有牌
    if (this.tileManager.getRemainingCount() === 0) {
      return this.handleHuangZhuang(); // 黄庄
    }

    const tile = this.tileManager.drawTile();
    player.drawTile(tile);

    // 检查是否可以暗杠
    const canGang = this.checkCanGang(player);
    if (canGang) {
      return {
        tile,
        canGang,
        canWin: this.checkCanWin(player)
      };
    }

    return {
      tile,
      canWin: this.checkCanWin(player)
    };
  }

  /**
   * 出牌
   */
  discardTile(playerIndex, tileId) {
    if (this.state !== GAME_STATE.PLAYING) return null;
    if (playerIndex !== this.currentPlayerIndex) return null;

    const player = this.players[playerIndex];
    const tile = player.discardTile(tileId);

    if (!tile) return null;

    this.lastDiscardedTile = tile;
    this.lastDiscarder = playerIndex;

    // 检查其他玩家是否可以吃碰杠胡
    const possibleActions = this.checkOtherPlayersActions(playerIndex, tile);

    if (possibleActions.hasAny) {
      this.state = GAME_STATE.WAIT_ACTION;
      this.pendingActions = possibleActions.actions;
      return {
        tile,
        pendingActions: possibleActions.actions,
        waitTimeout: 5000 // 5秒响应时间
      };
    }

    // 没有任何动作请求，下一个玩家摸牌
    this.moveToNextPlayer();
    return { tile, nextPlayer: this.currentPlayerIndex };
  }

  /**
   * 检查其他玩家的动作可能性
   */
  checkOtherPlayersActions(discarderIndex, tile) {
    const result = {
      hasAny: false,
      actions: {}
    };

    // 下家可以吃（只有下家）
    const nextIndex = (discarderIndex + 1) % 4;
    const nextPlayer = this.players[nextIndex];
    const chiOptions = this.checkCanChi(nextPlayer, tile);
    if (chiOptions.length > 0) {
      result.actions[nextIndex] = { chi: chiOptions };
      result.hasAny = true;
    }

    // 任意玩家可以碰、杠、胡
    for (let i = 0; i < 4; i++) {
      if (i === discarderIndex) continue;

      const player = this.players[i];
      const playerActions = result.actions[i] || {};

      // 碰
      const canPeng = this.checkCanPeng(player, tile);
      if (canPeng) {
        playerActions.peng = true;
        result.hasAny = true;
      }

      // 杠（直杠）
      const canGang = this.checkCanDirectGang(player, tile);
      if (canGang) {
        playerActions.gang = 'direct';
        result.hasAny = true;
      }

      // 胡
      const canWin = this.checkCanWinWithTile(player, tile);
      if (canWin) {
        playerActions.win = canWin;
        result.hasAny = true;
      }

      if (Object.keys(playerActions).length > 0) {
        result.actions[i] = playerActions;
      }
    }

    return result;
  }

  /**
   * 检查是否可以吃
   */
  checkCanChi(player, tile) {
    if (player.melds.length > 0) return []; // 已经吃过碰过就不能再吃
    if (tile.type === 'feng' || tile.type === 'jian') return []; // 字牌不能吃

    const chiOptions = [];
    const tiles = player.tiles;

    // 检查左边吃 (tile-1, tile-2)
    const left1 = tiles.filter(t => t.type === tile.type && t.value === tile.value - 1);
    const left2 = tiles.filter(t => t.type === tile.type && t.value === tile.value - 2);
    if (left1.length > 0 && left2.length > 0 && tile.value >= 3) {
      chiOptions.push({
        type: 'left',
        tiles: [left2[0], left1[0], tile]
      });
    }

    // 检查中间吃 (tile-1, tile+1)
    const mid1 = tiles.filter(t => t.type === tile.type && t.value === tile.value - 1);
    const mid2 = tiles.filter(t => t.type === tile.type && t.value === tile.value + 1);
    if (mid1.length > 0 && mid2.length > 0 && tile.value >= 2 && tile.value <= 8) {
      chiOptions.push({
        type: 'middle',
        tiles: [mid1[0], tile, mid2[0]]
      });
    }

    // 检查右边吃 (tile+1, tile+2)
    const right1 = tiles.filter(t => t.type === tile.type && t.value === tile.value + 1);
    const right2 = tiles.filter(t => t.type === tile.type && t.value === tile.value + 2);
    if (right1.length > 0 && right2.length > 0 && tile.value <= 7) {
      chiOptions.push({
        type: 'right',
        tiles: [tile, right1[0], right2[0]]
      });
    }

    return chiOptions;
  }

  /**
   * 检查是否可以碰
   */
  checkCanPeng(player, tile) {
    const sameTiles = player.tiles.filter(t =>
      t.type === tile.type && t.value === tile.value
    );
    return sameTiles.length >= 2;
  }

  /**
   * 检查是否可以直杠
   */
  checkCanDirectGang(player, tile) {
    const sameTiles = player.tiles.filter(t =>
      t.type === tile.type && t.value === tile.value
    );
    return sameTiles.length >= 3;
  }

  /**
   * 检查是否可以暗杠或续杠
   */
  checkCanGang(player) {
    const gangOptions = [];

    // 续杠：检查已有的碰牌组
    for (let meld of player.melds) {
      if (meld.type === 'peng') {
        const hasFourth = player.tiles.some(t =>
          t.type === meld.tiles[0].type && t.value === meld.tiles[0].value
        );
        if (hasFourth) {
          gangOptions.push({
            type: 'continue',
            tile: meld.tiles[0]
          });
        }
      }
    }

    // 暗杠：手牌中有四张相同的
    const counts = {};
    for (let t of player.tiles) {
      const key = `${t.type}-${t.value}`;
      counts[key] = (counts[key] || 0) + 1;
    }
    for (let [key, count] of Object.entries(counts)) {
      if (count === 4) {
        const [type, value] = key.split('-');
        gangOptions.push({
          type: 'hidden',
          tile: { type, value: parseInt(value) }
        });
      }
    }

    return gangOptions;
  }

  /**
   * 检查玩家是否可以自摸
   */
  checkCanWin(player) {
    return this.winChecker.checkWin(player.tiles, {
      drawnTile: player.drawnTile,
      isSelfDraw: true,
      melds: player.melds
    });
  }

  /**
   * 检查玩家是否可以胡某张牌
   */
  checkCanWinWithTile(player, tile) {
    const testTiles = [...player.tiles, tile];
    return this.winChecker.checkWin(testTiles, {
      isSelfDraw: false,
      melds: player.melds
    });
  }

  /**
   * 处理玩家动作响应
   */
  handleAction(playerIndex, action, data) {
    if (this.state !== GAME_STATE.WAIT_ACTION) return null;

    const player = this.players[playerIndex];
    const playerActions = this.pendingActions[playerIndex];

    if (!playerActions) {
      // 该玩家没有动作请求
      return null;
    }

    // 处理优先级：胡 > 杠 > 碰 > 吃
    // 检查是否有更高优先级的动作被触发
    let highestPriority = null;

    switch (action) {
      case GAME_ACTION.WIN:
        return this.handleWin(playerIndex, this.lastDiscarder, playerActions.win);

      case GAME_ACTION.GANG:
        return this.handleGang(playerIndex, data);

      case GAME_ACTION.PENG:
        return this.handlePeng(playerIndex);

      case GAME_ACTION.CHI:
        return this.handleChi(playerIndex, data);

      case GAME_ACTION.PASS:
        // 玩家放弃动作
        delete this.pendingActions[playerIndex];
        this.checkAndProceed();
        return null;
    }
  }

  /**
   * 处理吃牌
   */
  handleChi(playerIndex, chiData) {
    const player = this.players[playerIndex];
    const tile = this.lastDiscardedTile;
    const fromPlayer = this.players[this.lastDiscarder];

    player.chi(chiData.tiles, fromPlayer.id);
    this.lastDiscardedTile = null;

    // 吃牌后，该玩家需要出牌
    this.currentPlayerIndex = playerIndex;
    this.state = GAME_STATE.PLAYING;

    return { type: 'chi', player: playerIndex };
  }

  /**
   * 处理碰牌
   */
  handlePeng(playerIndex) {
    const player = this.players[playerIndex];
    const tile = this.lastDiscardedTile;
    const fromPlayer = this.players[this.lastDiscarder];

    player.peng(tile, fromPlayer.id);
    this.lastDiscardedTile = null;

    // 碰牌后，该玩家需要出牌
    this.currentPlayerIndex = playerIndex;
    this.state = GAME_STATE.PLAYING;

    return { type: 'peng', player: playerIndex };
  }

  /**
   * 处理杠牌
   */
  handleGang(playerIndex, gangData) {
    const player = this.players[playerIndex];
    const tile = this.lastDiscardedTile || gangData.tile;

    if (gangData.type === 'direct') {
      const fromPlayer = this.players[this.lastDiscarder];
      player.gangDirect(tile, fromPlayer.id);
      this.lastDiscardedTile = null;

      // 杠后需要摸牌（杠上开花）
      const newTile = this.tileManager.drawTile();
      player.drawTile(newTile);

      // 检查是否可以杠上开花
      const canWin = this.checkCanWin(player);
      if (canWin) {
        canWin.isGangKai = true;
        return this.handleWin(playerIndex, null, canWin);
      }

      // 检查是否可以继续杠或出牌
      this.currentPlayerIndex = playerIndex;
      this.state = GAME_STATE.PLAYING;

      return {
        type: 'gang',
        player: playerIndex,
        gangType: 'direct',
        drawnTile: newTile,
        canGang: this.checkCanGang(player)
      };
    } else if (gangData.type === 'continue') {
      player.gangContinue(gangData.tile);

      // 续杠后摸牌
      const newTile = this.tileManager.drawTile();
      player.drawTile(newTile);

      const canWin = this.checkCanWin(player);
      if (canWin) {
        canWin.isGangKai = true;
        return this.handleWin(playerIndex, null, canWin);
      }

      this.currentPlayerIndex = playerIndex;
      this.state = GAME_STATE.PLAYING;

      return {
        type: 'gang',
        player: playerIndex,
        gangType: 'continue',
        drawnTile: newTile,
        canGang: this.checkCanGang(player)
      };
    } else if (gangData.type === 'hidden') {
      player.gangHidden(gangData.tile);

      // 暗杠后继续摸牌
      const newTile = this.tileManager.drawTile();
      player.drawTile(newTile);

      const canWin = this.checkCanWin(player);
      if (canWin) {
        canWin.isGangKai = true;
        return this.handleWin(playerIndex, null, canWin);
      }

      this.currentPlayerIndex = playerIndex;
      this.state = GAME_STATE.PLAYING;

      return {
        type: 'gang',
        player: playerIndex,
        gangType: 'hidden',
        drawnTile: newTile,
        canGang: this.checkCanGang(player)
      };
    }
  }

  /**
   * 处理胡牌
   */
  handleWin(winnerIndex, loserIndex, winResult) {
    const winner = this.players[winnerIndex];
    const loser = loserIndex !== null ? this.players[loserIndex] : null;

    // 计算分数
    const scoreDetail = this.scoreCalculator.calculateScore(winResult, winner, loser, {
      players: this.players
    });

    this.state = GAME_STATE.GAME_OVER;

    return {
      type: 'win',
      winner: winnerIndex,
      loser: loserIndex,
      winResult,
      scoreDetail,
      gameState: this.getGameState()
    };
  }

  /**
   * 处理黄庄（牌摸完没人胡）
   */
  handleHuangZhuang() {
    this.state = GAME_STATE.GAME_OVER;
    return {
      type: 'huangzhuang',
      message: '黄庄，本局结束'
    };
  }

  /**
   * 检查是否所有玩家都已响应，然后继续游戏
   */
  checkAndProceed() {
    // 检查是否还有人可以胡（胡优先级最高）
    for (let [index, actions] of Object.entries(this.pendingActions)) {
      if (actions.win) {
        // 自动胡牌
        return this.handleWin(parseInt(index), this.lastDiscarder, actions.win);
      }
    }

    // 检查是否还有人可以杠
    for (let [index, actions] of Object.entries(this.pendingActions)) {
      if (actions.gang) {
        return this.handleGang(parseInt(index), { type: actions.gang });
      }
    }

    // 检查是否还有人可以碰
    for (let [index, actions] of Object.entries(this.pendingActions)) {
      if (actions.peng) {
        return this.handlePeng(parseInt(index));
      }
    }

    // 检查是否还有人可以吃（只有下家）
    const nextIndex = (this.lastDiscarder + 1) % 4;
    if (this.pendingActions[nextIndex] && this.pendingActions[nextIndex].chi) {
      // 自动选择一个吃法
      const chiOptions = this.pendingActions[nextIndex].chi;
      return this.handleChi(nextIndex, chiOptions[0]);
    }

    // 所有人都放弃，下一个玩家摸牌
    this.pendingActions = {};
    this.state = GAME_STATE.PLAYING;
    this.moveToNextPlayer();

    return { nextPlayer: this.currentPlayerIndex };
  }

  /**
   * 移动到下一个玩家
   */
  moveToNextPlayer() {
    this.currentPlayerIndex = (this.currentPlayerIndex + 1) % 4;
  }

  /**
   * 获取游戏状态（用于同步）
   */
  getGameState() {
    return {
      roomId: this.roomId,
      state: this.state,
      currentPlayer: this.currentPlayerIndex,
      banker: this.bankerIndex,
      remainingTiles: this.tileManager.getRemainingCount(),
      lastDiscardedTile: this.lastDiscardedTile,
      players: this.players.map(p => p.getState())
    };
  }

  /**
   * 获取玩家完整状态（包含手牌）
   */
  getPlayerFullState(playerId) {
    const player = this.players.find(p => p.id === playerId);
    if (!player) return null;

    return {
      ...this.getGameState(),
      myState: player.getFullState(),
      pendingActions: this.pendingActions[this.players.indexOf(player)] || null
    };
  }
}

module.exports = { MahjongGame, GAME_STATE, GAME_ACTION };