<template>
  <div class="home-container">
    <div class="logo-section">
      <h1>安庆麻将</h1>
      <p class="subtitle">多人在线对战</p>
    </div>

    <div class="login-section" v-if="!connected">
      <input
        v-model="playerName"
        placeholder="输入你的昵称"
        class="name-input"
      />
      <button @click="handleConnect" class="connect-btn">开始游戏</button>
    </div>

    <div class="room-section" v-else>
      <div class="room-actions">
        <button @click="createRoom" class="create-btn">创建房间</button>
      </div>

      <div class="room-list">
        <h3>房间列表</h3>
        <div v-if="roomList.length === 0" class="empty-tip">
          暂无房间，请创建一个新房间
        </div>
        <div v-for="room in roomList" :key="room.roomId" class="room-card">
          <div class="room-info">
            <span class="room-id">{{ room.roomId }}</span>
            <span class="player-count">{{ room.playerCount }}/4人</span>
          </div>
          <button
            @click="joinRoom(room.roomId)"
            :disabled="room.playerCount >= 4"
            class="join-btn"
          >
            加入
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useGameStore } from '../stores/game'
import socket from '../socket'

export default {
  name: 'Home',
  setup() {
    const router = useRouter()
    const store = useGameStore()
    const playerName = ref('')
    const connected = ref(false)
    const roomList = ref([])

    // Socket事件监听
    socket.on('connect', () => {
      connected.value = true
      socket.emit('get-room-list')
    })

    socket.on('room-list', (list) => {
      roomList.value = list
    })

    socket.on('room-created', (data) => {
      store.onRoomCreated(data)
      router.push(`/game/${data.roomId}`)
    })

    socket.on('room-joined', (data) => {
      store.onRoomJoined(data)
      router.push(`/game/${data.roomId}`)
    })

    const handleConnect = () => {
      if (!playerName.value.trim()) return
      store.connect(playerName.value)
    }

    const createRoom = () => {
      store.createRoom()
    }

    const joinRoom = (roomId) => {
      store.joinRoom(roomId)
    }

    return {
      playerName,
      connected,
      roomList,
      handleConnect,
      createRoom,
      joinRoom
    }
  }
}
</script>

<style scoped>
.home-container {
  max-width: 600px;
  margin: 0 auto;
  padding: 40px 20px;
}

.logo-section {
  text-align: center;
  margin-bottom: 40px;
}

.logo-section h1 {
  font-size: 48px;
  color: #ffd700;
  margin-bottom: 10px;
}

.subtitle {
  color: #aaa;
  font-size: 18px;
}

.login-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
}

.name-input {
  width: 300px;
  padding: 15px 20px;
  border: none;
  border-radius: 10px;
  font-size: 16px;
  background: rgba(255,255,255,0.1);
  color: #fff;
}

.name-input::placeholder {
  color: #888;
}

.connect-btn, .create-btn {
  padding: 15px 40px;
  border: none;
  border-radius: 10px;
  font-size: 18px;
  cursor: pointer;
  background: linear-gradient(135deg, #ffd700 0%, #ffb700 100%);
  color: #1a3a2f;
  transition: transform 0.2s;
}

.connect-btn:hover, .create-btn:hover {
  transform: scale(1.05);
}

.room-section {
  margin-top: 30px;
}

.room-actions {
  margin-bottom: 30px;
}

.room-list h3 {
  margin-bottom: 20px;
  color: #ffd700;
}

.empty-tip {
  color: #888;
  text-align: center;
  padding: 20px;
}

.room-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 20px;
  background: rgba(255,255,255,0.1);
  border-radius: 10px;
  margin-bottom: 10px;
}

.room-info {
  display: flex;
  gap: 20px;
}

.join-btn {
  padding: 8px 20px;
  border: none;
  border-radius: 5px;
  background: #4CAF50;
  color: #fff;
  cursor: pointer;
}

.join-btn:disabled {
  background: #666;
  cursor: not-allowed;
}
</style>