/**
 * 玩家类
 * 管理玩家手牌、吃碰杠状态、分数等
 */

class Player {
  constructor(id, name, position) {
    this.id = id;
    this.name = name;
    this.position = position; // 东南西北位置 0-3
    this.isBanker = false;    // 是否庄家
    this.isReady = false;

    // 手牌
    this.tiles = [];          // 手牌数组
    this.drawnTile = null;    // 摸到的牌（未打入手中）

    // 明牌区
    this.melds = [];          // 吃碰杠的牌组
    this.discards = [];       // 打出的牌

    // 状态
    this.flowerCount = 0;     // 花数（用于算分）
    this.gangScore = 0;       // 杠分累计

    // 正反包追踪
    this.feedRecords = {};    // 记录给谁吃了多少口 {playerId: {chi: 0, peng: 0, gang: 0}}
  }

  /**
   * 添加牌到手牌
   */
  addTile(tile) {
    this.tiles.push(tile);
  }

  /**
   * 摸牌
   */
  drawTile(tile) {
    this.drawnTile = tile;
  }

  /**
   * 将摸到的牌加入手牌
   */
  acceptDrawnTile() {
    if (this.drawnTile) {
      this.tiles.push(this.drawnTile);
      this.drawnTile = null;
      this.sortTiles();
    }
  }

  /**
   * 出牌
   */
  discardTile(tileId) {
    const index = this.tiles.findIndex(t => t.id === tileId);
    if (index !== -1) {
      const tile = this.tiles.splice(index, 1)[0];
      this.discards.push(tile);
      return tile;
    }
    // 也可能是刚摸的牌
    if (this.drawnTile && this.drawnTile.id === tileId) {
      const tile = this.drawnTile;
      this.drawnTile = null;
      this.discards.push(tile);
      return tile;
    }
    return null;
  }

  /**
   * 排序手牌
   */
  sortTiles() {
    this.tiles.sort((a, b) => {
      const typeOrder = { wan: 0, tiao: 1, tong: 2, feng: 3, jian: 4 };
      if (typeOrder[a.type] !== typeOrder[b.type]) {
        return typeOrder[a.type] - typeOrder[b.type];
      }
      return a.value - b.value;
    });
  }

  /**
   * 吃牌
   * @param {Array} tiles 用于吃的三张牌（包括新牌）
   * @param {string} fromPlayer 提供牌的玩家ID
   */
  chi(tiles, fromPlayer) {
    this.melds.push({
      type: 'chi',
      tiles: tiles,
      from: fromPlayer
    });
    // 从手牌移除两张
    for (let i = 0; i < 2; i++) {
      const idx = this.tiles.findIndex(t => t.id === tiles[i].id);
      if (idx !== -1) this.tiles.splice(idx, 1);
    }
    this.recordFeed(fromPlayer, 'chi');
  }

  /**
   * 碰牌
   */
  peng(tile, fromPlayer) {
    this.melds.push({
      type: 'peng',
      tiles: [tile, tile, tile],
      from: fromPlayer
    });
    // 从手牌移除两张
    let removed = 0;
    for (let i = this.tiles.length - 1; i >= 0 && removed < 2; i--) {
      if (this.tiles[i].type === tile.type && this.tiles[i].value === tile.value) {
        this.tiles.splice(i, 1);
        removed++;
      }
    }
    this.recordFeed(fromPlayer, 'peng');
  }

  /**
   * 直杠（别人打的牌，自己有三张）
   */
  gangDirect(tile, fromPlayer) {
    this.melds.push({
      type: 'gang',
      tiles: [tile, tile, tile, tile],
      from: fromPlayer,
      gangType: 'direct' // 直杠
    });
    // 从手牌移除三张
    let removed = 0;
    for (let i = this.tiles.length - 1; i >= 0 && removed < 3; i--) {
      if (this.tiles[i].type === tile.type && this.tiles[i].value === tile.value) {
        this.tiles.splice(i, 1);
        removed++;
      }
    }
    this.gangScore += 2; // 直杠2花
    this.recordFeed(fromPlayer, 'gang');
  }

  /**
   * 续杠（碰后再杠）
   */
  gangContinue(tile) {
    // 找到对应的碰牌组
    const pengMeld = this.melds.find(m =>
      m.type === 'peng' &&
      m.tiles[0].type === tile.type &&
      m.tiles[0].value === tile.value
    );
    if (pengMeld) {
      pengMeld.type = 'gang';
      pengMeld.tiles.push(tile);
      pengMeld.gangType = 'continue';
      // 从手牌移除一张
      const idx = this.tiles.findIndex(t => t.id === tile.id);
      if (idx !== -1) this.tiles.splice(idx, 1);
      this.gangScore += 2; // 续杠2花
    }
  }

  /**
   * 暗杠（自己四张）
   */
  gangHidden(tile) {
    const meldTiles = [];
    for (let i = this.tiles.length - 1; i >= 0; i--) {
      if (this.tiles[i].type === tile.type && this.tiles[i].value === tile.value) {
        meldTiles.push(this.tiles.splice(i, 1)[0]);
        if (meldTiles.length === 4) break;
      }
    }
    this.melds.push({
      type: 'gang',
      tiles: meldTiles,
      gangType: 'hidden' // 暗杠
    });
    this.gangScore += 3; // 暗杠3花
  }

  /**
   * 记录吃碰杠来源（用于正反包）
   */
  recordFeed(fromPlayer, action) {
    if (!this.feedRecords[fromPlayer]) {
      this.feedRecords[fromPlayer] = { chi: 0, peng: 0, gang: 0 };
    }
    this.feedRecords[fromPlayer][action]++;
  }

  /**
   * 检查是否门清（无吃碰杠）
   */
  isMenQing() {
    return this.melds.filter(m => m.type !== 'gang' || m.gangType === 'hidden').length === 0;
  }

  /**
   * 获取手牌总数（包括摸到的牌）
   */
  getTileCount() {
    return this.tiles.length + (this.drawnTile ? 1 : 0);
  }

  /**
   * 获取所有牌（包括明牌）
   */
  getAllTiles() {
    const all = [...this.tiles];
    if (this.drawnTile) all.push(this.drawnTile);
    return all;
  }

  /**
   * 清空玩家状态（新局）
   */
  reset() {
    this.tiles = [];
    this.drawnTile = null;
    this.melds = [];
    this.discards = [];
    this.flowerCount = 0;
    this.gangScore = 0;
    this.feedRecords = {};
  }

  /**
   * 获取游戏状态（用于同步给前端）
   */
  getState() {
    return {
      id: this.id,
      name: this.name,
      position: this.position,
      isBanker: this.isBanker,
      isReady: this.isReady,
      tileCount: this.tiles.length,
      drawnTile: this.drawnTile ? { type: this.drawnTile.type, value: this.drawnTile.value } : null,
      melds: this.melds.map(m => ({
        type: m.type,
        tiles: m.tiles.map(t => ({ type: t.type, value: t.value })),
        gangType: m.gangType
      })),
      discards: this.discards.map(t => ({ type: t.type, value: t.value })),
      flowerCount: this.flowerCount,
      isMenQing: this.isMenQing()
    };
  }

  /**
   * 获取完整状态（包含手牌详情，仅自己可见）
   */
  getFullState() {
    return {
      ...this.getState(),
      tiles: this.tiles.map(t => ({ id: t.id, type: t.type, value: t.value, name: t.name })),
      drawnTile: this.drawnTile ? { id: this.drawnTile.id, type: this.drawnTile.type, value: this.drawnTile.value, name: this.drawnTile.name } : null
    };
  }
}

module.exports = Player;