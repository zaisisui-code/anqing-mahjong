<template>
  <div class="game-container">
    <!-- 游戏桌面 -->
    <div class="game-table">
      <!-- 四个玩家位置 -->
      <div v-for="(pos, index) in positions" :key="index"
           :class="['player-area', pos.name]">
        <PlayerHand
          :player="players[index]"
          :isMe="index === myPosition"
          :myState="myState"
          :isMyTurn="isMyTurn && index === myPosition"
          @discard="handleDiscard"
        />
      </div>

      <!-- 中央信息 -->
      <div class="center-info">
        <div class="remaining-count">
          剩余: {{ gameState?.remainingTiles || 0 }}张
        </div>
        <div class="current-turn" v-if="gameState">
          当前: {{ getPositionName(gameState.currentPlayer) }}
        </div>
      </div>

      <!-- 最后打出的牌 -->
      <div class="last-tile" v-if="lastDiscardedTile">
        <TileCard :tile="lastDiscardedTile" />
      </div>
    </div>

    <!-- 操作面板 -->
    <ActionPanel
      v-if="pendingActions"
      :actions="pendingActions"
      @action="handleAction"
    />

    <!-- 准备按钮 -->
    <div class="ready-section" v-if="gameState?.state === 'ready'">
      <button @click="handleReady" class="ready-btn">准备</button>
    </div>

    <!-- 游戏结束弹窗 -->
    <div class="game-over-modal" v-if="gameState?.state === 'game_over'">
      <div class="modal-content">
        <h2>游戏结束</h2>
        <ScoreBoard :result="gameState" />
        <button @click="handleLeave" class="leave-btn">返回大厅</button>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useGameStore } from '../stores/game'
import socket from '../socket'
import PlayerHand from '../components/PlayerHand.vue'
import TileCard from '../components/TileCard.vue'
import ActionPanel from '../components/ActionPanel.vue'
import ScoreBoard from '../components/ScoreBoard.vue'

export default {
  name: 'Game',
  components: {
    PlayerHand,
    TileCard,
    ActionPanel,
    ScoreBoard
  },
  setup() {
    const route = useRoute()
    const router = useRouter()
    const store = useGameStore()

    const gameState = ref(null)
    const myState = ref(null)
    const myPosition = ref(-1)
    const pendingActions = ref(null)
    const lastDiscardedTile = ref(null)

    const positions = [
      { name: 'south' },  // 下(自己)
      { name: 'east' },   // 右
      { name: 'north' },  // 上
      { name: 'west' }    // 左
    ]

    const players = computed(() => gameState.value?.players || [])
    const isMyTurn = computed(() => {
      if (!gameState.value) return false
      return gameState.value.currentPlayer === myPosition.value
    })

    const getPositionName = (index) => {
      const names = ['南(你)', '东', '北', '西']
      return names[index]
    }

    // Socket事件
    socket.on('game-started', (state) => {
      gameState.value = state
    })

    socket.on('your-state', (state) => {
      myState.value = state.myState
      myPosition.value = state.myState.position
    })

    socket.on('draw-tile', (data) => {
      if (myState.value) {
        myState.value.drawnTile = data.tile
      }
    })

    socket.on('tile-discarded', (data) => {
      lastDiscardedTile.value = data.tile
      gameState.value = data.gameState
    })

    socket.on('action-request', (data) => {
      pendingActions.value = data.actions
    })

    socket.on('action-result', (data) => {
      pendingActions.value = null
      gameState.value = data.gameState
    })

    socket.on('game-over', (data) => {
      gameState.value = data.gameState
    })

    socket.on('player-joined', (data) => {
      gameState.value = data.gameState
    })

    const handleDiscard = (tile) => {
      socket.emit('discard-tile', tile)
    }

    const handleAction = (action, data) => {
      pendingActions.value = null
      socket.emit('action-response', { action, ...data })
    }

    const handleReady = () => {
      socket.emit('start-game')
    }

    const handleLeave = () => {
      store.leaveRoom()
      router.push('/')
    }

    onMounted(() => {
      if (!socket.connected) {
        router.push('/')
      }
    })

    onUnmounted(() => {
      socket.off('game-started')
      socket.off('your-state')
      socket.off('draw-tile')
      socket.off('tile-discarded')
      socket.off('action-request')
      socket.off('action-result')
      socket.off('game-over')
      socket.off('player-joined')
    })

    return {
      gameState,
      myState,
      myPosition,
      pendingActions,
      lastDiscardedTile,
      positions,
      players,
      isMyTurn,
      getPositionName,
      handleDiscard,
      handleAction,
      handleReady,
      handleLeave
    }
  }
}
</script>

<style scoped>
.game-container {
  width: 100%;
  height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
}

.game-table {
  width: 800px;
  height: 800px;
  background: radial-gradient(ellipse at center, #3a6a5a 0%, #2d5a4a 100%);
  border-radius: 50%;
  position: relative;
  border: 10px solid #1a3a2f;
  box-shadow: inset 0 0 50px rgba(0,0,0,0.3);
}

.player-area {
  position: absolute;
  width: 200px;
  height: 150px;
}

.player-area.south {
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
}

.player-area.east {
  right: 20px;
  top: 50%;
  transform: translateY(-50%);
}

.player-area.north {
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
}

.player-area.west {
  left: 20px;
  top: 50%;
  transform: translateY(-50%);
}

.center-info {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
}

.remaining-count, .current-turn {
  font-size: 18px;
  color: #ffd700;
  margin: 10px 0;
}

.last-tile {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  margin-top: 60px;
}

.ready-section {
  position: absolute;
  bottom: 100px;
  left: 50%;
  transform: translateX(-50%);
}

.ready-btn {
  padding: 20px 60px;
  font-size: 24px;
  border: none;
  border-radius: 10px;
  background: #ffd700;
  color: #1a3a2f;
  cursor: pointer;
}

.game-over-modal {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0,0,0,0.8);
  display: flex;
  justify-content: center;
  align-items: center;
}

.modal-content {
  background: #2d5a4a;
  padding: 40px;
  border-radius: 20px;
  text-align: center;
}

.modal-content h2 {
  color: #ffd700;
  margin-bottom: 20px;
}

.leave-btn {
  padding: 15px 30px;
  font-size: 18px;
  border: none;
  border-radius: 10px;
  background: #ffd700;
  color: #1a3a2f;
  cursor: pointer;
  margin-top: 20px;
}
</style>