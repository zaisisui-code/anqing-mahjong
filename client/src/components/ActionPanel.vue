<template>
  <div class="action-panel">
    <div class="panel-title">选择操作</div>
    <div class="actions">
      <button
        v-if="actions.win"
        @click="$emit('action', 'win', actions.win)"
        class="action-btn win-btn"
      >
        胡
      </button>
      <button
        v-if="actions.gang"
        @click="handleGang"
        class="action-btn gang-btn"
      >
        杠
      </button>
      <button
        v-if="actions.peng"
        @click="$emit('action', 'peng')"
        class="action-btn peng-btn"
      >
        碰
      </button>
      <button
        v-if="actions.chi && actions.chi.length > 0"
        @click="showChiOptions = true"
        class="action-btn chi-btn"
      >
        吃 ({{ actions.chi.length }})
      </button>
      <button
        @click="$emit('action', 'pass')"
        class="action-btn pass-btn"
      >
        跳过
      </button>
    </div>

    <!-- 吃牌选项弹窗 -->
    <div class="chi-options" v-if="showChiOptions">
      <div class="chi-option" v-for="(option, index) in actions.chi" :key="index"
           @click="$emit('action', 'chi', option); showChiOptions = false">
        <TileCard v-for="tile in option.tiles" :key="tile.id" :tile="tile" class="chi-tile" />
      </div>
    </div>
  </div>
</template>

<script>
import { ref } from 'vue'
import TileCard from './TileCard.vue'

export default {
  name: 'ActionPanel',
  components: { TileCard },
  props: {
    actions: {
      type: Object,
      required: true
    }
  },
  emits: ['action'],
  setup() {
    const showChiOptions = ref(false)

    const handleGang = () => {
      showChiOptions.value = false
    }

    return {
      showChiOptions,
      handleGang
    }
  }
}
</script>

<style scoped>
.action-panel {
  position: fixed;
  bottom: 50px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(0, 0, 0, 0.9);
  padding: 20px 30px;
  border-radius: 15px;
  z-index: 100;
}

.panel-title {
  text-align: center;
  color: #ffd700;
  margin-bottom: 15px;
  font-size: 18px;
}

.actions {
  display: flex;
  gap: 15px;
}

.action-btn {
  padding: 15px 30px;
  border: none;
  border-radius: 10px;
  font-size: 18px;
  cursor: pointer;
  font-weight: bold;
  transition: transform 0.2s;
}

.action-btn:hover {
  transform: scale(1.1);
}

.win-btn {
  background: linear-gradient(135deg, #ff6b6b 0%, #c41e3a 100%);
  color: #fff;
  animation: pulse 1s infinite;
}

.gang-btn {
  background: linear-gradient(135deg, #ffd700 0%, #ffb700 100%);
  color: #1a3a2f;
}

.peng-btn {
  background: linear-gradient(135deg, #4CAF50 0%, #45a049 100%);
  color: #fff;
}

.chi-btn {
  background: linear-gradient(135deg, #2196F3 0%, #1976D2 100%);
  color: #fff;
}

.pass-btn {
  background: #666;
  color: #fff;
}

@keyframes pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.05); }
}

.chi-options {
  position: absolute;
  bottom: 100%;
  left: 0;
  background: rgba(0, 0, 0, 0.95);
  padding: 15px;
  border-radius: 10px;
  margin-bottom: 10px;
}

.chi-option {
  display: flex;
  gap: 5px;
  padding: 10px;
  cursor: pointer;
  border-radius: 5px;
  transition: background 0.2s;
}

.chi-option:hover {
  background: rgba(255, 255, 255, 0.1);
}

.chi-tile {
  transform: scale(0.8);
}
</style>