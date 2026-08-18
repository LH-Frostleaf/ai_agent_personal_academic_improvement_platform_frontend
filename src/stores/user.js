import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useUserStore = defineStore('user', () => {
  const token = ref(localStorage.getItem('token') || '')
  const userInfo = ref(JSON.parse(localStorage.getItem('userInfo') || 'null'))

  function setUser(data) {
    // 登陆成功后，储存后端返回的用户信息和 token
    const payload = data.data  // 提取内层
    token.value = payload.access_token
    userInfo.value = payload.user || null
    localStorage.setItem('token', payload.access_token)
    localStorage.setItem('userInfo', JSON.stringify(userInfo.value))
  }

  function clearUser() {
    // 登出时，清除用户信息和 token
    token.value = ''
    userInfo.value = null
    localStorage.removeItem('token')
    localStorage.removeItem('userInfo')
  }

  function isLoggedIn() {
    // 判断用户是否已登录
    return !!token.value  // ！！：将 token.value 转换为布尔值
  }

  return { token, userInfo, setUser, clearUser, isLoggedIn }
})