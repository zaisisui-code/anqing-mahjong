/**
 * 麻将牌管理器
 * 安庆麻将共136张牌：万条筒(各9种×4张)、东南西北(4种×4张)、中发白(3种×4张)
 */

const TILE_TYPES = {
  WAN: 'wan',    // 万子 1-9
  TIAO: 'tiao',  // 条子 1-9
  TONG: 'tong',  // 筒子 1-9
  FENG: 'feng',  // 风：东南西北
  JIAN: 'jian'   // 箭：中发白
};

// 麻将牌名称映射
const TILE_NAMES = {
  wan: ['一万', '二万', '三万', '四万', '五万', '六万', '七万', '八万', '九万'],
  tiao: ['一条', '二条', '三条', '四条', '五条', '六条', '七条', '八条', '九条'],
  tong: ['一筒', '二筒', '三筒', '四筒', '五筒', '六筒', '七筒', '八筒', '九筒'],
  feng: ['东', '南', '西', '北'],
  jian: ['中', '发', '白']
};

class TileManager {
  constructor() {
    this.tiles = [];
    this.discardedTiles = []; // 已打出的牌
  }

  /**
   * 初始化136张牌
   */
  initTiles() {
    this.tiles = [];

    // 万条筒各9种，每种4张
    for (let type of ['wan', 'tiao', 'tong']) {
      for (let value = 1; value <= 9; value++) {
        for (let i = 0; i < 4; i++) {
          this.tiles.push({
            type,
            value,
            id: `${type}-${value}-${i}`,
            name: TILE_NAMES[type][value - 1]
          });
        }
      }
    }

    // 风牌：东南西北，各4张
    for (let value = 1; value <= 4; value++) {
      for (let i = 0; i < 4; i++) {
        this.tiles.push({
          type: 'feng',
          value,
          id: `feng-${value}-${i}`,
          name: TILE_NAMES.feng[value - 1]
        });
      }
    }

    // 箭牌：中发白，各4张
    for (let value = 1; value <= 3; value++) {
      for (let i = 0; i < 4; i++) {
        this.tiles.push({
          type: 'jian',
          value,
          id: `jian-${value}-${i}`,
          name: TILE_NAMES.jian[value - 1]
        });
      }
    }

    return this.tiles;
  }

  /**
   * 洗牌
   */
  shuffle() {
    for (let i = this.tiles.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.tiles[i], this.tiles[j]] = [this.tiles[j], this.tiles[i]];
    }
    return this.tiles;
  }

  /**
   * 发牌 - 每人13张，留一张给庄家摸
   * @param {number} playerCount 玩家数量(默认4)
   * @returns {Array} 每个玩家的手牌数组
   */
  deal(playerCount = 4) {
    const hands = [];
    for (let i = 0; i < playerCount; i++) {
      hands.push([]);
    }

    // 每人发13张牌
    for (let round = 0; round < 13; round++) {
      for (let player = 0; player < playerCount; player++) {
        const tile = this.tiles.pop();
        hands[player].push(tile);
      }
    }

    // 对手牌排序
    for (let hand of hands) {
      this.sortTiles(hand);
    }

    return hands;
  }

  /**
   * 摸牌
   */
  drawTile() {
    if (this.tiles.length === 0) {
      return null; // 牌已摸完，黄庄
    }
    return this.tiles.pop();
  }

  /**
   * 获取剩余牌数
   */
  getRemainingCount() {
    return this.tiles.length;
  }

  /**
   * 记录打出的牌
   */
  addDiscardedTile(tile) {
    this.discardedTiles.push(tile);
  }

  /**
   * 对手牌排序
   * @param {Array} tiles 手牌数组
   */
  sortTiles(tiles) {
    tiles.sort((a, b) => {
      // 先按类型排序：万 < 条 < 筒 < 风 < 箭
      const typeOrder = { wan: 0, tiao: 1, tong: 2, feng: 3, jian: 4 };
      if (typeOrder[a.type] !== typeOrder[b.type]) {
        return typeOrder[a.type] - typeOrder[b.type];
      }
      // 同类型按数值排序
      return a.value - b.value;
    });
  }

  /**
   * 判断两张牌是否相同（类型和数值）
   */
  isSameTile(tile1, tile2) {
    return tile1.type === tile2.type && tile1.value === tile2.value;
  }

  /**
   * 判断是否是万条筒牌
   */
  isSuitTile(tile) {
    return tile.type === 'wan' || tile.type === 'tiao' || tile.type === 'tong';
  }

  /**
   * 判断是否是风牌
   */
  isFengTile(tile) {
    return tile.type === 'feng';
  }

  /**
   * 判断是否是箭牌
   */
  isJianTile(tile) {
    return tile.type === 'jian';
  }

  /**
   * 判断是否是字牌（风+箭）
   */
  isZiTile(tile) {
    return this.isFengTile(tile) || this.isJianTile(tile);
  }

  /**
   * 判断是否是幺九牌（1或9的万条筒，以及所有字牌）
   */
  isYaoJiuTile(tile) {
    if (this.isZiTile(tile)) return true;
    return tile.value === 1 || tile.value === 9;
  }
}

module.exports = { TileManager, TILE_TYPES, TILE_NAMES };