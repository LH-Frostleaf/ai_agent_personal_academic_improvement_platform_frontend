<template>
  <div class="diagnosis-page">
    <el-card shadow="hover" class="action-card">
      <div class="action-area">
        <h2>📊 学业诊断</h2>
        <p style="color: #909399; margin-bottom: 16px;">
          基于你最近 30 天的错题、成绩和学习时长，生成个性化诊断报告。
        </p>
        <el-button
          type="primary"
          size="large"
          :loading="generating"
          @click="handleGenerate"
        >
          {{ generating ? '诊断生成中...' : '开始诊断' }}
        </el-button>
      </div>
    </el-card>

    <!-- 诊断结果展示 -->
    <el-card v-if="report" shadow="hover" class="report-card">
      <template #header>
        <div class="report-header">
          <span>📋 诊断报告</span>
          <span style="font-size: 14px; color: #909399;">
            生成时间：{{ formatDate(report.generated_at) }}
          </span>
        </div>
      </template>

      <!-- 总结 -->
      <div class="summary-section">
        <h3>📌 诊断总结</h3>
        <p class="summary-text">{{ report.summary }}</p>
      </div>

      <!-- 薄弱知识点列表 -->
      <div class="weak-points-section">
        <h3>🔍 薄弱知识点（按优先级排序）</h3>
        <el-table :data="report.weak_points" style="width:100%">
          <el-table-column prop="subject" label="学科" width="120" />
          <el-table-column prop="name" label="知识点" />
          <el-table-column prop="priority" label="优先级分数" width="140">
            <template #default="{ row }">
              <el-progress
                :percentage="Math.round(row.priority * 100)"
                :color="row.priority > 0.6 ? '#F56C6C' : '#E6A23C'"
                :format="() => row.priority.toFixed(2)"
              />
            </template>
          </el-table-column>
          <el-table-column prop="reason" label="原因分析" />
          <el-table-column label="操作" width="120">
            <template #default="{ row }">
              <el-button
                size="small"
                type="primary"
                plain
                @click="goToResources(row)"
              >
                查看资源
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </el-card>

    <!-- 暂无报告 -->
    <el-card v-else-if="!generating && !loading" shadow="hover" class="empty-card">
      <el-empty description="还没有诊断报告，点击「开始诊断」生成第一份报告吧" :image-size="120" />
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { diagnosisApi } from '@/api/diagnosis'

const router = useRouter()
const generating = ref(false)
const loading = ref(false)
const report = ref(null)

const handleGenerate = async () => {
  generating.value = true
  try {
    const res = await diagnosisApi.generate()
    report.value = res.data.data
    ElMessage.success('诊断报告生成成功！')
  } catch (error) {
    if (error.response?.status === 400) {
      ElMessage.warning(error.response.data.detail || '数据不足，请先上传错题')
    } else {
      ElMessage.error('生成失败，请稍后重试')
    }
  } finally {
    generating.value = false
  }
}

const loadLatestReport = async () => {
  loading.value = true
  try {
    const res = await diagnosisApi.getLatest()
    if (res.data.data) {
      report.value = res.data.data
    }
  } catch (error) {
    // 忽略 404，表示没有报告
  } finally {
    loading.value = false
  }
}

const goToResources = (kp) => {
  router.push({
    path: '/resources',
    query: { kp_id: kp.kp_id }
  })
}

const formatDate = (dateStr) => {
  if (!dateStr) return '--'
  const d = new Date(dateStr)
  return d.toLocaleString('zh-CN')
}

onMounted(() => {
  loadLatestReport()
})
</script>

<style scoped>
.diagnosis-page {
  display: flex;
  flex-direction: column;
  gap: 20px;
  height: 100%;
}

.action-card,
.report-card,
.empty-card {
  width: 100%;
}

.action-area {
  text-align: center;
  padding: 20px 0;
}

.report-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.summary-section,
.weak-points-section {
  margin-bottom: 24px;
}

.summary-text {
  background: #f5f7fa;
  padding: 16px 20px;
  border-radius: 8px;
  line-height: 1.8;
  color: #2c3e50;
  font-size: 16px;
}

h3 {
  margin-bottom: 12px;
  font-weight: 600;
  color: #2c3e50;
}
</style>