/**
 * 安庆麻将算分器
 * 公式: 底分 + (胡分 + 杠分) × 花数
 */

class ScoreCalculator {
  constructor() {
    this.baseScore = 1; // 底分
  }

  /**
   * 计算最终得分
   * @param {Object} winResult 胡牌结果
   * @param {Object} player 获胜玩家
   * @param {Object} loser 输家(点炮者，自摸时为null)
   * @param {Object} gameInfo 游戏信息
   * @returns {Object} 分数详情
   */
  calculateScore(winResult, player, loser, gameInfo) {
    const scoreDetail = {
      winner: player.id,
      winType: winResult.type,
      isSelfDraw: winResult.isSelfDraw,
      flowers: 0,
      gangScore: player.gangScore,
      winScore: 0,
      finalScores: {}  // 各玩家最终得分变化
    };

    // 计算花数
    scoreDetail.flowers = this.calculateFlowers(winResult, player, gameInfo);

    // 计算胡分
    scoreDetail.winScore = this.calculateWinScore(winResult, scoreDetail.flowers);

    // 杠分
    const gangTotal = player.gangScore;

    // 最终公式: 底分 + (胡分 + 杠分) × 花数
    const totalPerFlower = scoreDetail.winScore + gangTotal;
    const finalScore = this.baseScore + totalPerFlower * scoreDetail.flowers;

    // 分配分数
    if (winResult.isSelfDraw) {
      // 自摸：其他三家各付
      for (let p of gameInfo.players) {
        if (p.id !== player.id) {
          scoreDetail.finalScores[p.id] = -finalScore;
        }
      }
      scoreDetail.finalScores[player.id] = finalScore * 3;
    } else {
      // 点炮：点炮者付
      scoreDetail.finalScores[loser.id] = -finalScore;
      scoreDetail.finalScores[player.id] = finalScore;
    }

    // 正反包计算
    this.applyBaoBao(scoreDetail, player, loser, gameInfo);

    return scoreDetail;
  }

  /**
   * 计算花数
   */
  calculateFlowers(winResult, player, gameInfo) {
    let flowers = winResult.flowers || 2;

    // 杠分花数（已记录在player.gangScore中）
    // 这里是计算胡牌时的额外花数

    // 门清
    if (winResult.specialTypes && winResult.specialTypes.includes('门清')) {
      flowers += 2;
    }

    // 单吊胡
    if (winResult.specialTypes && winResult.specialTypes.includes('单吊')) {
      flowers += 2;
    }

    // 抢杠胡
    if (winResult.isQiangGang) {
      flowers += 3;
    }

    // 杠上开花
    if (winResult.isGangKai) {
      flowers += 2;
      if (winResult.gangCount > 1) {
        flowers += 2 * (winResult.gangCount - 1);
      }
    }

    // 天胡
    if (winResult.type === '天胡') {
      flowers = 10;
    }

    return flowers;
  }

  /**
   * 计算胡分
   */
  calculateWinScore(winResult, flowers) {
    // 胡分基础值
    let winScore = 0;

    // 根据牌型计算
    switch (winResult.type) {
      case '平胡':
        winScore = 2;
        break;
      case '七小对':
        winScore = winResult.isSelfDraw ? 10 : 5;
        break;
      case '豪华七对':
        winScore = winResult.isSelfDraw ? 20 : 10;
        break;
      case '十三烂':
        winScore = 5;
        break;
      case '七星归位':
        winScore = 10;
        break;
      case '碰碰胡':
        winScore = winResult.isSelfDraw ? 10 : 5;
        break;
      case '天胡':
        winScore = 10;
        break;
    }

    // 特殊牌型加成
    if (winResult.specialTypes) {
      for (let special of winResult.specialTypes) {
        switch (special) {
          case '清一色':
            winScore += winResult.isSelfDraw ? 10 : 5;
            break;
          case '混一色':
            winScore += 3;
            break;
          case '一条龙':
            winScore += 3;
            break;
          case '全幺':
            winScore += winResult.isSelfDraw ? 5 : 0;
            break;
        }
      }
    }

    return winScore;
  }

  /**
   * 杠分计算
   */
  calculateGangScore(gangType, isFeng = false) {
    switch (gangType) {
      case 'direct': // 直杠
        return 2;
      case 'continue': // 续杠
        return 2;
      case 'hidden': // 暗杠
        return 3;
      case 'feng_direct': // 明风杠
        return 3;
      case 'feng_hidden': // 暗风杠
        return 4;
      default:
        return 0;
    }
  }

  /**
   * 风刻分（风碰、风刻）
   */
  calculateFengKeScore(tile) {
    if (tile.type === 'feng') {
      return 1;
    }
    return 0;
  }

  /**
   * 正反包计算
   * 三口: 吃三口顺+5花，反+10花; 碰三口顺+10花，反+20花
   * 四口: 吃四口顺+10花，反+20花; 碰四口顺+20花，反+40花
   */
  applyBaoBao(scoreDetail, winner, loser, gameInfo) {
    // 检查每个玩家的feed记录
    for (let player of gameInfo.players) {
      if (player.id === winner.id) continue;

      const feedRecord = winner.feedRecords[player.id];
      if (!feedRecord) continue;

      // 计算吃碰杠的总口数
      const chiCount = feedRecord.chi || 0;
      const pengCount = feedRecord.peng || 0;
      const gangCount = feedRecord.gang || 0;

      // 吃的口数（一个顺子算一口）
      // 碰的口数（一个刻子算一口）
      // 杠的口数（一个杠算一口）

      // 三口判定
      if (chiCount + pengCount + gangCount >= 3) {
        // 顺包（赢家是喂牌者）
        const isShunBao = player.id === loser?.id;
        // 反包（喂牌者是赢家）

        let baoBaoFlowers = 0;
        if (chiCount >= 3) {
          baoBaoFlowers = isShunBao ? 5 : 10;
        } else if (pengCount >= 3) {
          baoBaoFlowers = isShunBao ? 10 : 20;
        } else if (chiCount + pengCount + gangCount >= 3) {
          // 综合三口
          baoBaoFlowers = isShunBao ? 5 : 10;
        }

        // 四口判定
        if (chiCount + pengCount + gangCount >= 4) {
          if (chiCount >= 4) {
            baoBaoFlowers = isShunBao ? 10 : 20;
          } else if (pengCount >= 4) {
            baoBaoFlowers = isShunBao ? 20 : 40;
          } else {
            baoBaoFlowers = isShunBao ? 10 : 20;
          }
        }

        scoreDetail.flowers += baoBaoFlowers;
        scoreDetail.baoBao = {
          type: isShunBao ? '顺包' : '反包',
          flowers: baoBaoFlowers,
          feeder: player.id
        };
      }
    }
  }

  /**
   * 无花果检测（没有任何花数加成）
   */
  checkNoFlower(winResult, player, gameInfo) {
    // 无花果: +5花
    // 检查是否有任何杠分、特殊牌型等
    if (player.gangScore === 0 &&
        !winResult.specialTypes ||
        winResult.specialTypes.length === 0) {
      return 5;
    }
    return 0;
  }
}

module.exports = ScoreCalculator;