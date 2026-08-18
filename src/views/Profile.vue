<template>
  <div class="profile-page">
    <el-card shadow="hover">
      <template #header><span>👤 个人信息</span></template>
      <el-descriptions :column="1" border>
        <el-descriptions-item label="用户名">{{ userStore.userInfo?.username || '--' }}</el-descriptions-item>
        <el-descriptions-item label="用户 ID">{{ userStore.userInfo?.id || '--' }}</el-descriptions-item>
        <el-descriptions-item label="注册时间">{{ userStore.userInfo?.created_at || '--' }}</el-descriptions-item>
      </el-descriptions>
      <div style="margin-top:20px"><el-button type="primary" @click="router.push('/dashboard')">返回工作台</el-button></div>
    </el-card>
  </div>
</template>
<script setup>
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
const router = useRouter()
const userStore = useUserStore()
</script>
<style scoped>
.profile-page { height: 100%; display: flex; justify-content: center; align-items: flex-start; padding-top: 40px; }
.profile-page :deep(.el-card) { width: 500px; }
</style>