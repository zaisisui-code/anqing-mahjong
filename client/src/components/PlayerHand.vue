<template>
  <div class="player-hand" :class="{ 'my-hand': isMe }">
    <div class="player-info">
      <span class="player-name">{{ player?.name || '等待中' }}</span>
      <span class="player-status">
        <span v-if="player?.isBanker" class="banker">庄</span>
        <span v-if="player?.tileCount" class="tile-count">{{ player.tileCount }}张</span>
      </span>
    </div>

    <!-- 自己的手牌 -->
    <div class="my-tiles" v-if="isMe && myState">
      <div class="melds-section" v-if="myState.melds && myState.melds.length > 0">
        <template v-for="(meld, meldIndex) in myState.melds" :key="meldIndex">
          <TileCard
            v-for="tile in meld.tiles"
            :key="tile.id"
            :tile="tile"
            class="meld-tile"
          />
        </template>
      </div>

      <div class="hand-tiles">
        <TileCard
          v-for="tile in myState.tiles"
          :key="tile.id"
          :tile="tile"
          :is-selected="selectedTile?.id === tile.id"
          @click="handleTileClick(tile)"
        />
      </div>

      <div class="drawn-tile" v-if="myState.drawnTile && isMyTurn">
        <TileCard
          :tile="myState.drawnTile"
          :is-selected="selectedTile?.id === myState.drawnTile.id"
          @click="handleTileClick(myState.drawnTile)"
        />
      </div>

      <div class="actions" v-if="isMyTurn && !pendingActions">
        <button @click="handleDiscard" :disabled="!selectedTile" class="discard-btn">
          出牌
        </button>
      </div>
    </div>

    <!-- 别人的手牌（只显示背面） -->
    <div class="other-hand" v-else>
      <div class="other-tiles">
        <div v-for="n in (player?.tileCount || 0)" :key="n" class="other-tile">
          🀫
        </div>
      </div>

      <!-- 别人打出的牌 -->
      <div class="discards" v-if="player?.discards && player.discards.length > 0">
        <TileCard
          v-for="(tile, index) in player.discards.slice(-6)"
          :key="index"
          :tile="tile"
          class="discard-tile"
        />
      </div>

      <!-- 明牌区 -->
      <div class="melds" v-if="player?.melds && player.melds.length > 0">
        <div v-for="(meld, meldIndex) in player.melds" :key="meldIndex" class="other-meld">
          <span class="meld-type">{{ getMeldTypeName(meld.type) }}</span>
          <TileCard
            v-for="(tile, tileIndex) in meld.tiles"
            :key="tileIndex"
            :tile="tile"
            class="meld-tile"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref } from 'vue'
import TileCard from './TileCard.vue'

export default {
  name: 'PlayerHand',
  components: { TileCard },
  props: {
    player: Object,
    isMe: Boolean,
    myState: Object,
    isMyTurn: Boolean,
    pendingActions: Object
  },
  emits: ['discard'],
  setup(props, { emit }) {
    const selectedTile = ref(null)

    const handleTileClick = (tile) => {
      selectedTile.value = tile
    }

    const handleDiscard = () => {
      if (selectedTile.value) {
        emit('discard', selectedTile.value)
        selectedTile.value = null
      }
    }

    const getMeldTypeName = (type) => {
      const names = {
        chi: '吃',
        peng: '碰',
        gang: '杠'
      }
      return names[type] || ''
    }

    return {
      selectedTile,
      handleTileClick,
      handleDiscard,
      getMeldTypeName
    }
  }
}
</script>

<style scoped>
.player-hand {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.player-info {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
  font-size: 14px;
}

.player-name {
  font-weight: bold;
}

.player-status {
  display: flex;
  gap: 5px;
}

.banker {
  background: #ffd700;
  color: #1a3a2f;
  padding: 2px 6px;
  border-radius: 3px;
  font-size: 12px;
}

.tile-count {
  color: #888;
}

.my-hand {
  width: 100%;
}

.melds-section {
  display: flex;
  gap: 5px;
  margin-bottom: 10px;
}

.meld-tile {
  transform: scale(0.8);
}

.hand-tiles {
  display: flex;
  gap: 5px;
  flex-wrap: wrap;
  justify-content: center;
}

.drawn-tile {
  margin-left: 15px;
  display: flex;
  align-items: center;
}

.actions {
  margin-top: 15px;
}

.discard-btn {
  padding: 10px 30px;
  border: none;
  border-radius: 5px;
  background: #ffd700;
  color: #1a3a2f;
  cursor: pointer;
  font-size: 16px;
}

.discard-btn:disabled {
  background: #666;
  cursor: not-allowed;
}

.other-hand {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
}

.other-tiles {
  display: flex;
  gap: 2px;
  flex-wrap: wrap;
  justify-content: center;
}

.other-tile {
  width: 30px;
  height: 40px;
  background: #4a4a4a;
  border-radius: 4px;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 20px;
}

.discards {
  display: flex;
  gap: 2px;
  margin-top: 5px;
}

.discard-tile {
  transform: scale(0.6);
}

.melds {
  display: flex;
  flex-direction: column;
  gap: 3px;
  margin-top: 5px;
}

.other-meld {
  display: flex;
  align-items: center;
  gap: 3px;
}

.meld-type {
  font-size: 12px;
  color: #ffd700;
}
</style>