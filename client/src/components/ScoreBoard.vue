<template>
  <div class="score-board">
    <div class="winner-info" v-if="result.winner !== undefined">
      <h3 class="winner-title">🎉 {{ winnerName }} 胡了! 🎉</h3>
      <div class="win-type">{{ result.winResult?.type || '平胡' }}</div>
      <div class="special-types" v-if="result.winResult?.specialTypes">
        <span v-for="type in result.winResult.specialTypes" :key="type" class="special-tag">
          {{ type }}
        </span>
      </div>
    </div>

    <div class="scores-section" v-if="result.scoreDetail">
      <h4>得分详情</h4>
      <div class="score-item">
        <span>底分:</span>
        <span>1</span>
      </div>
      <div class="score-item" v-if="result.scoreDetail.flowers">
        <span>花数:</span>
        <span>{{ result.scoreDetail.flowers }}花</span>
      </div>
      <div class="score-item" v-if="result.scoreDetail.gangScore">
        <span>杠分:</span>
        <span>{{ result.scoreDetail.gangScore }}花</span>
      </div>
      <div class="score-item" v-if="result.scoreDetail.winScore">
        <span>胡分:</span>
        <span>{{ result.scoreDetail.winScore }}花</span>
      </div>
      <div class="score-item bao-bao" v-if="result.scoreDetail.baoBao">
        <span>{{ result.scoreDetail.baoBao.type }}:</span>
        <span>{{ result.scoreDetail.baoBao.flowers }}花</span>
      </div>
    </div>

    <div class="player-scores" v-if="result.scoreDetail?.finalScores">
      <h4>玩家得分</h4>
      <div
        v-for="(score, playerId) in result.scoreDetail.finalScores"
        :key="playerId"
        class="player-score"
        :class="{ winner: score > 0, loser: score < 0 }"
      >
        <span class="player-id">{{ getPlayerName(playerId) }}</span>
        <span class="score-value">{{ score > 0 ? '+' : '' }}{{ score }}</span>
      </div>
    </div>
  </div>
</template>

<script>
import { computed } from 'vue'

export default {
  name: 'ScoreBoard',
  props: {
    result: {
      type: Object,
      required: true
    },
    players: {
      type: Array,
      default: () => []
    }
  },
  setup(props) {
    const winnerName = computed(() => {
      if (props.result.winner === undefined) return ''
      const positions = ['南', '东', '北', '西']
      return positions[props.result.winner] || '未知'
    })

    const getPlayerName = (playerId) => {
      const player = props.players.find(p => p.id === playerId)
      return player?.name || playerId
    }

    return {
      winnerName,
      getPlayerName
    }
  }
}
</script>

<style scoped>
.score-board {
  text-align: left;
}

.winner-info {
  text-align: center;
  margin-bottom: 20px;
  padding-bottom: 20px;
  border-bottom: 2px solid rgba(255, 255, 255, 0.2);
}

.winner-title {
  color: #ffd700;
  font-size: 28px;
  margin-bottom: 10px;
}

.win-type {
  font-size: 24px;
  color: #fff;
  margin-bottom: 10px;
}

.special-types {
  display: flex;
  gap: 10px;
  justify-content: center;
  flex-wrap: wrap;
}

.special-tag {
  background: rgba(255, 215, 0, 0.2);
  color: #ffd700;
  padding: 5px 10px;
  border-radius: 5px;
  font-size: 14px;
}

.scores-section {
  margin-bottom: 20px;
}

.scores-section h4,
.player-scores h4 {
  color: #ffd700;
  margin-bottom: 10px;
  font-size: 16px;
}

.score-item,
.player-score {
  display: flex;
  justify-content: space-between;
  padding: 8px 15px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 5px;
  margin-bottom: 5px;
}

.bao-bao {
  color: #ff6b6b;
}

.player-scores {
  padding-top: 20px;
  border-top: 2px solid rgba(255, 255, 255, 0.2);
}

.player-score.winner .score-value {
  color: #4CAF50;
}

.player-score.loser .score-value {
  color: #ff6b6b;
}

.score-value {
  font-weight: bold;
}
</style>