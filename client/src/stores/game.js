import { defineStore } from 'pinia'
import socket from '../socket'

export const useGameStore = defineStore('game', {
  state: () => ({
    connected: false,
    playerName: '',
    roomId: null,
    roomList: [],
    gameState: null,
    myState: null,
    myPosition: -1,
    pendingActions: null,
    currentRoomId: null
  }),

  getters: {
    isMyTurn: (state) => {
      if (!state.gameState) return false
      return state.gameState.currentPlayer === state.myPosition
    },

    players: (state) => {
      return state.gameState?.players || []
    }
  },

  actions: {
    connect(name) {
      this.playerName = name
      socket.connect()
      socket.emit('set-name', { name })
    },

    createRoom() {
      socket.emit('create-room', { name: this.playerName })
    },

    joinRoom(roomId) {
      socket.emit('join-room', { roomId, name: this.playerName })
    },

    leaveRoom() {
      socket.emit('leave-room')
      this.currentRoomId = null
      this.gameState = null
      this.myState = null
    },

    setReady() {
      socket.emit('start-game')
    },

    discardTile(tile) {
      socket.emit('discard-tile', tile)
    },

    respondAction(action, data = {}) {
      socket.emit('action-response', { action, ...data })
    },

    // Socket事件处理
    onRoomCreated(data) {
      this.currentRoomId = data.roomId
      this.myPosition = data.position
      this.gameState = data.gameState
    },

    onRoomJoined(data) {
      this.currentRoomId = data.roomId
      this.myPosition = data.position
      this.gameState = data.gameState
    },

    onRoomList(list) {
      this.roomList = list
    },

    onGameState(state) {
      this.gameState = state
    },

    onMyState(state) {
      this.myState = state
      this.pendingActions = state.pendingActions
    },

    onDrawTile(data) {
      if (this.myState) {
        this.myState.drawnTile = data.tile
      }
    },

    onActionRequest(data) {
      this.pendingActions = data.actions
    },

    onGameOver(data) {
      this.gameState = data.gameState
    }
  }
})