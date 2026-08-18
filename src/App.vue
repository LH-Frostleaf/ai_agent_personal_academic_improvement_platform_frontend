<script setup>
import { onMounted } from 'vue'
import { useUserStore } from '@/stores/user'

const userStore = useUserStore()

onMounted(() => {
  // 页面加载时，从 localStorage 恢复登录状态
  const token = localStorage.getItem('token')
  const userInfo = localStorage.getItem('userInfo')
  if (token && !userStore.token) {
    userStore.token.value = token
    userStore.userInfo = JSON.parse(userInfo || 'null')
  }
})
</script>

<template>
  <router-view />
</template>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}
html,
body,
#app {
  height: 100%;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}
</style>