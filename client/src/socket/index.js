import { io } from 'socket.io-client'

const getServerUrl = () => {
  if (process.env.VUE_APP_SERVER_URL) {
    return process.env.VUE_APP_SERVER_URL
  }

  const savedUrl = localStorage.getItem('mahjong_server_url')
  if (savedUrl) {
    return savedUrl
  }

  if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    const protocol = window.location.protocol === 'https:' ? 'https:' : 'http:'
    return `${protocol}//${window.location.hostname}:3000`
  }

  return 'http://localhost:3000'
}

const socket = io(getServerUrl(), {
  autoConnect: false,
  transports: ['websocket', 'polling']
})

// 监听连接错误，提示用户可能需要配置服务器地址
socket.on('connect_error', (error) => {
  console.error('连接服务器失败:', error)
  if (error.type === 'TransportError') {
    console.warn('提示: 如果使用Netlify部署，需要在环境变量中配置 VITE_SERVER_URL')
  }
})

export default socket