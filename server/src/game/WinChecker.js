/**
 * 胡牌判断器
 * 检测安庆麻将各种胡牌牌型
 */

class WinChecker {
  constructor() {}

  /**
   * 判断是否可以胡牌
   * @param {Array} tiles 手牌（14张）
   * @param {Object} options 额外信息 {melds, drawnTile, isSelfDraw}
   * @returns {Object|null} 胡牌结果，包含牌型信息
   */
  checkWin(tiles, options = {}) {
    const allTiles = [...tiles];
    if (options.drawnTile) {
      allTiles.push(options.drawnTile);
    }

    // 必须有14张牌才能胡
    if (allTiles.length !== 14) {
      return null;
    }

    // 检查各种特殊牌型
    const specialWins = this.checkSpecialWins(allTiles, options);
    if (specialWins) {
      return specialWins;
    }

    // 检查标准胡牌
    const standardWin = this.checkStandardWin(allTiles, options);
    if (standardWin) {
      return standardWin;
    }

    return null;
  }

  /**
   * 检查特殊牌型
   */
  checkSpecialWins(tiles, options) {
    // 七小对
    if (this.isSevenPairs(tiles)) {
      const result = { type: '七小对', flowers: 5 };
      // 检查豪华七对（有四张相同的牌）
      if (this.isLuxurySevenPairs(tiles)) {
        result.type = '豪华七对';
        result.flowers = 10;
      }
      result.isSelfDraw = options.isSelfDraw;
      if (options.isSelfDraw) result.flowers *= 2;
      return result;
    }

    // 十三烂（手中14张牌，任意两张牌之间不能凑成顺子或刻子）
    if (this.isThirteenRotten(tiles)) {
      return { type: '十三烂', flowers: 5, isSelfDraw: options.isSelfDraw };
    }

    // 七星归位（东南西北中发白各一张+任意一张万条筒）
    if (this.isSevenStars(tiles)) {
      return { type: '七星归位', flowers: 10, isSelfDraw: options.isSelfDraw };
    }

    return null;
  }

  /**
   * 检查七小对
   */
  isSevenPairs(tiles) {
    const counts = this.getTileCounts(tiles);
    const pairs = Object.values(counts).filter(c => c >= 2);
    // 需要7对
    if (pairs.length !== 7) return false;
    // 每种牌必须是2张或4张
    for (let count of Object.values(counts)) {
      if (count !== 2 && count !== 4) return false;
    }
    return true;
  }

  /**
   * 检查豪华七对（至少有一组4张相同的牌）
   */
  isLuxurySevenPairs(tiles) {
    const counts = this.getTileCounts(tiles);
    return Object.values(counts).some(c => c === 4);
  }

  /**
   * 检查十三烂
   * 任意两张牌之间不能凑成顺子或刻子
   */
  isThirteenRotten(tiles) {
    // 统计每种牌的数量
    const counts = this.getTileCounts(tiles);

    // 检查万条筒：同一类型中，数值差不能小于3，且每种最多一张
    for (let type of ['wan', 'tiao', 'tong']) {
      const values = tiles.filter(t => t.type === type).map(t => t.value);
      if (values.length > 0) {
        // 检查是否有重复
        const valueCounts = {};
        for (let v of values) {
          if (valueCounts[v]) return false; // 有重复牌，不是十三烂
          valueCounts[v] = 1;
        }
        // 检查数值差
        values.sort((a, b) => a - b);
        for (let i = 0; i < values.length - 1; i++) {
          if (values[i + 1] - values[i] < 3) return false; // 可以凑成顺子或刻子
        }
      }
    }

    // 检查字牌：每种最多一张
    for (let type of ['feng', 'jian']) {
      const values = tiles.filter(t => t.type === type).map(t => t.value);
      const valueCounts = {};
      for (let v of values) {
        if (valueCounts[v]) return false;
        valueCounts[v] = 1;
      }
    }

    return true;
  }

  /**
   * 检查七星归位
   * 七种字牌(东南西北中发白)各一张，再加任意一张万条筒作为将
   */
  isSevenStars(tiles) {
    const counts = this.getTileCounts(tiles);

    // 必须有东南西北中发白各一张
    const fengValues = [1, 2, 3, 4]; // 东南西北
    const jianValues = [1, 2, 3];   // 中发白

    for (let v of fengValues) {
      const key = `feng-${v}`;
      if (counts[key] !== 1) return false;
    }
    for (let v of jianValues) {
      const key = `jian-${v}`;
      if (counts[key] !== 1) return false;
    }

    // 剩下的必须是万条筒的一对将
    const remaining = tiles.filter(t => t.type !== 'feng' && t.type !== 'jian');
    if (remaining.length !== 2) return false;
    if (remaining[0].type !== remaining[1].type) return false;
    if (remaining[0].value !== remaining[1].value) return false;

    return true;
  }

  /**
   * 检查标准胡牌（四副+一对将）
   */
  checkStandardWin(tiles, options) {
    const counts = this.getTileCounts(tiles);

    // 尝试找将牌
    for (let [key, count] of Object.entries(counts)) {
      if (count >= 2) {
        // 尝试以这对牌为将
        const remainingCounts = { ...counts };
        remainingCounts[key] -= 2;

        // 尝试组成四副牌
        if (this.canFormMelds(remainingCounts)) {
          const result = this.analyzeWinType(tiles, options, key);
          return result;
        }
      }
    }

    return null;
  }

  /**
   * 判断剩余牌能否组成顺子或刻子
   */
  canFormMelds(counts) {
    // 复制counts避免修改原对象
    const c = { ...counts };

    // 按类型处理
    for (let type of ['wan', 'tiao', 'tong']) {
      for (let value = 1; value <= 9; value++) {
        const key = `${type}-${value}`;

        // 先处理刻子
        while (c[key] >= 3) {
          c[key] -= 3;
        }

        // 处理顺子
        if (c[key] > 0) {
          // 尝试组成顺子
          if (value <= 7) {
            const nextKey = `${type}-${value + 1}`;
            const nextNextKey = `${type}-${value + 2}`;
            while (c[key] > 0 && c[nextKey] > 0 && c[nextNextKey] > 0) {
              c[key]--;
              c[nextKey]--;
              c[nextNextKey]--;
            }
          }
          // 如果还有剩余，说明不能组成有效牌型
          if (c[key] > 0) return false;
        }
      }
    }

    // 字牌只能组刻子
    for (let type of ['feng', 'jian']) {
      const maxVal = type === 'feng' ? 4 : 3;
      for (let value = 1; value <= maxVal; value++) {
        const key = `${type}-${value}`;
        while (c[key] >= 3) {
          c[key] -= 3;
        }
        if (c[key] > 0) return false;
      }
    }

    // 检查是否所有牌都处理完了
    for (let count of Object.values(c)) {
      if (count > 0) return false;
    }

    return true;
  }

  /**
   * 分析胡牌类型（清一色、混一色、碰碰胡等）
   */
  analyzeWinType(tiles, options, pairKey) {
    const result = {
      type: '平胡',
      flowers: 2,
      pairKey,
      isSelfDraw: options.isSelfDraw,
      specialTypes: []
    };

    // 检查碰碰胡（全是刻子）
    const melds = options.melds || [];
    const hasOnlyPengGang = melds.every(m => m.type === 'peng' || m.type === 'gang');
    if (hasOnlyPengGang && this.isPengPengHu(tiles, pairKey)) {
      result.specialTypes.push('碰碰胡');
      result.flowers += 5;
    }

    // 检查清一色
    if (this.isQingYiSe(tiles, melds)) {
      result.specialTypes.push('清一色');
      result.flowers += 5;
    }

    // 检查混一色
    if (this.isHunYiSe(tiles, melds)) {
      result.specialTypes.push('混一色');
      result.flowers += 3;
    }

    // 检查一条龙（同花色123456789）
    if (this.isYiTiaoLong(tiles)) {
      result.specialTypes.push('一条龙');
      result.flowers += 3;
    }

    // 检查全幺（所有牌都是幺九牌）
    if (this.isQuanYao(tiles, melds)) {
      result.specialTypes.push('全幺');
      result.flowers += 5;
    }

    // 检查门清
    if (this.isMenQingWin(tiles, melds)) {
      result.specialTypes.push('门清');
      result.flowers += 2;
    }

    // 检查单吊
    if (this.isDanDiao(tiles, options.drawnTile, pairKey)) {
      result.specialTypes.push('单吊');
      result.flowers += 2;
    }

    // 自摸加倍某些牌型
    if (options.isSelfDraw) {
      if (result.specialTypes.includes('碰碰胡')) result.flowers += 5;
      if (result.specialTypes.includes('清一色')) result.flowers += 5;
      if (result.specialTypes.includes('七小对')) result.flowers += 5;
      if (result.specialTypes.includes('豪华七对')) result.flowers += 10;
    }

    return result;
  }

  /**
   * 检查碰碰胡
   */
  isPengPengHu(tiles, pairKey) {
    const counts = this.getTileCounts(tiles);
    // 除了将牌，其他都是刻子
    for (let [key, count] of Object.entries(counts)) {
      if (key === pairKey) {
        if (count !== 2) return false;
      } else {
        if (count !== 3 && count !== 0) return false;
      }
    }
    return true;
  }

  /**
   * 检查清一色（只有一种花色）
   */
  isQingYiSe(tiles, melds) {
    const allTypes = new Set();

    for (let t of tiles) {
      if (t.type !== 'feng' && t.type !== 'jian') {
        allTypes.add(t.type);
      } else {
        return false; // 有字牌，不是清一色
      }
    }

    for (let m of melds) {
      for (let t of m.tiles) {
        if (t.type !== 'feng' && t.type !== 'jian') {
          allTypes.add(t.type);
        } else {
          return false;
        }
      }
    }

    return allTypes.size === 1;
  }

  /**
   * 检查混一色（一种花色+字牌）
   */
  isHunYiSe(tiles, melds) {
    const suitTypes = new Set();
    let hasZiTile = false;

    for (let t of tiles) {
      if (t.type !== 'feng' && t.type !== 'jian') {
        suitTypes.add(t.type);
      } else {
        hasZiTile = true;
      }
    }

    for (let m of melds) {
      for (let t of m.tiles) {
        if (t.type !== 'feng' && t.type !== 'jian') {
          suitTypes.add(t.type);
        } else {
          hasZiTile = true;
        }
      }
    }

    return suitTypes.size === 1 && hasZiTile;
  }

  /**
   * 检查一条龙（同花色1-9各一张组成顺子）
   */
  isYiTiaoLong(tiles) {
    for (let type of ['wan', 'tiao', 'tong']) {
      const values = tiles.filter(t => t.type === type).map(t => t.value);
      const valueSet = new Set(values);
      if (values.length >= 9) {
        let hasDragon = true;
        for (let v = 1; v <= 9; v++) {
          if (!valueSet.has(v)) {
            hasDragon = false;
            break;
          }
        }
        if (hasDragon) return true;
      }
    }
    return false;
  }

  /**
   * 检查全幺（所有牌都是幺九牌）
   */
  isQuanYao(tiles, melds) {
    for (let t of tiles) {
      if (!this.isYaoJiu(t)) return false;
    }
    for (let m of melds) {
      for (let t of m.tiles) {
        if (!this.isYaoJiu(t)) return false;
      }
    }
    return true;
  }

  /**
   * 检查是否幺九牌
   */
  isYaoJiu(tile) {
    if (tile.type === 'feng' || tile.type === 'jian') return true;
    return tile.value === 1 || tile.value === 9;
  }

  /**
   * 检查门清胡
   */
  isMenQingWin(tiles, melds) {
    // 没有任何吃碰杠（暗杠可以）
    return melds.filter(m => m.type !== 'gang' || m.gangType !== 'hidden').length === 0;
  }

  /**
   * 检查单吊（手中只有一张牌等待配对）
   */
  isDanDiao(tiles, drawnTile, pairKey) {
    if (!drawnTile) return false;
    const key = `${drawnTile.type}-${drawnTile.value}`;
    return key === pairKey;
  }

  /**
   * 统计每种牌的数量
   */
  getTileCounts(tiles) {
    const counts = {};
    for (let t of tiles) {
      const key = `${t.type}-${t.value}`;
      counts[key] = (counts[key] || 0) + 1;
    }
    return counts;
  }

  /**
   * 检查天胡（庄家开局就胡）
   */
  isTianHu(tiles) {
    return tiles.length === 14 && this.checkWin(tiles, { isSelfDraw: true });
  }

  /**
   * 检查是否可以听牌
   */
  checkReadyTiles(tiles) {
    const readyTiles = [];
    // 尝试添加每一种牌，看是否能胡
    for (let type of ['wan', 'tiao', 'tong']) {
      for (let value = 1; value <= 9; value++) {
        const testTiles = [...tiles, { type, value }];
        if (this.checkWin(testTiles)) {
          readyTiles.push({ type, value });
        }
      }
    }
    for (let type of ['feng']) {
      for (let value = 1; value <= 4; value++) {
        const testTiles = [...tiles, { type, value }];
        if (this.checkWin(testTiles)) {
          readyTiles.push({ type, value });
        }
      }
    }
    for (let type of ['jian']) {
      for (let value = 1; value <= 3; value++) {
        const testTiles = [...tiles, { type, value }];
        if (this.checkWin(testTiles)) {
          readyTiles.push({ type, value });
        }
      }
    }
    return readyTiles;
  }
}

module.exports = WinChecker;