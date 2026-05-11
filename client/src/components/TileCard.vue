<template>
  <div class="tile-card" :class="[type, { selected: isSelected, hidden: isHidden }]">
    <div class="tile-content">
      <span v-if="!isHidden">{{ tileName }}</span>
      <span v-else>🀫</span>
    </div>
  </div>
</template>

<script>
export default {
  name: 'TileCard',
  props: {
    tile: {
      type: Object,
      required: true
    },
    isSelected: {
      type: Boolean,
      default: false
    },
    isHidden: {
      type: Boolean,
      default: false
    }
  },
  computed: {
    type() {
      return this.tile?.type || 'wan'
    },
    tileName() {
      if (!this.tile) return ''
      const names = {
        wan: ['一', '二', '三', '四', '五', '六', '七', '八', '九'],
        tiao: ['1', '2', '3', '4', '5', '6', '7', '8', '9'],
        tong: ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨'],
        feng: ['东', '南', '西', '北'],
        jian: ['中', '发', '白']
      }
      return names[this.tile.type]?.[this.tile.value - 1] || ''
    }
  }
}
</script>

<style scoped>
.tile-card {
  width: 50px;
  height: 70px;
  border-radius: 8px;
  background: linear-gradient(135deg, #fff 0%, #e8e8e8 100%);
  box-shadow: 2px 2px 5px rgba(0,0,0,0.2);
  display: flex;
  justify-content: center;
  align-items: center;
  cursor: pointer;
  transition: all 0.2s;
  border: 2px solid #ccc;
}

.tile-card:hover {
  transform: translateY(-5px);
  box-shadow: 3px 5px 10px rgba(0,0,0,0.3);
}

.tile-card.selected {
  transform: translateY(-10px);
  border-color: #ffd700;
  box-shadow: 0 0 15px rgba(255, 215, 0, 0.5);
}

.tile-content {
  font-size: 28px;
  font-weight: bold;
  color: #1a3a2f;
}

/* 万字牌颜色 */
.tile-card.wan .tile-content {
  color: #c41e3a;
}

/* 条子牌颜色 */
.tile-card.tiao .tile-content {
  color: #228b22;
}

/* 筒子牌颜色 */
.tile-card.tong .tile-content {
  color: #1e90ff;
}

/* 风牌颜色 */
.tile-card.feng .tile-content {
  color: #000;
}

/* 箭牌颜色 */
.tile-card.jian .tile-content {
  color: #c41e3a;
}

.tile-card.jian .tile-content:nth-child(2) {
  color: #228b22;
}

.tile-card.hidden {
  background: linear-gradient(135deg, #4a4a4a 0%, #2a2a2a 100%);
  border-color: #1a1a1a;
}

.tile-card.hidden .tile-content {
  color: #888;
}
</style>