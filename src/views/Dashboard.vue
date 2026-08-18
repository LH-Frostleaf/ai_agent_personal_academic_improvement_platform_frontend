<template>
  <div class="dashboard">
    <!-- 欢迎语 -->
    <div class="welcome-section">
      <h2>👋 你好，{{ userStore.userInfo?.username || '同学' }}</h2>
      <p class="welcome-desc">今天也要加油哦！</p>
    </div>

    <!-- 数据卡片 -->
    <el-row :gutter="20" class="stat-cards">
      <el-col :span="6" v-for="stat in stats" :key="stat.label">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-icon" :style="{ background: stat.color }">
            <el-icon :size="28"><component :is="stat.icon" /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ stat.value }}</div>
            <div class="stat-label">{{ stat.label }}</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 图表 + 快捷入口 -->
    <el-row :gutter="20">
      <el-col :span="16">
        <!-- 可切换的图表卡片 -->
        <el-card class="chart-card" shadow="hover">
          <template #header>
            <div class="chart-header">
              <span>{{ chartTitle }}</span>
              <div class="chart-nav">
                <el-button text @click="prevChart">
                  <el-icon><ArrowLeft /></el-icon>
                </el-button>
                <el-button text @click="nextChart">
                  <el-icon><ArrowRight /></el-icon>
                </el-button>
              </div>
            </div>
          </template>
          <div ref="chartRef" class="chart-container"></div>
        </el-card>
      </el-col>

      <el-col :span="8">
        <el-card class="quick-actions" shadow="hover">
          <template #header><span>快捷操作</span></template>
          <div class="action-grid">
            <div class="action-item" @click="navigateTo('/mistakes')">
              <el-icon :size="32"><Camera /></el-icon>
              <span>拍照上传错题</span>
            </div>
            <div class="action-item" @click="navigateTo('/study-profile')">
              <el-icon :size="32"><Edit /></el-icon>
              <span>更新学习情况</span>
            </div>
            <div class="action-item" @click="navigateTo('/resources')">
              <el-icon :size="32"><Reading /></el-icon>
              <span>查看推荐资源</span>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 最近错题 -->
    <el-card class="recent-mistakes" shadow="hover">
      <template #header>
        <div class="recent-header">
          <span>📝 最近错题</span>
          <el-button text type="primary" @click="navigateTo('/mistakes')">查看全部 →</el-button>
        </div>
      </template>
      <el-table :data="recentMistakes" style="width:100%" v-if="recentMistakes.length">
        <el-table-column prop="course_name" label="课程" width="120" />
        <!-- 使用 ocr_text 以匹配数据库字段 -->
        <el-table-column prop="ocr_text" label="题目内容" show-overflow-tooltip />
        <el-table-column prop="created_at" label="时间" width="180" />
      </el-table>
      <el-empty v-else description="还没有错题记录，快去上传吧！" :image-size="80" />
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick, computed, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { profileApi } from '@/api/profile'
import * as echarts from 'echarts'
import {
  Document,
  Clock,
  Star,
  TrendCharts,
  Camera,
  Edit,
  Reading,
  ArrowLeft,
  ArrowRight,
} from '@element-plus/icons-vue'

// ---------- 1. 图表配置（核心：添加新图表只需在这里加一项） ----------
const chartConfigs = [
  {
    key: 'score',
    title: '各科最近成绩',
    // 数据提取函数：从 profileData 中取出需要的数据
    getData: (profile) => ({
      categories: Object.keys(profile.latest_scores || {}),
      values: Object.values(profile.latest_scores || {}),
    }),
    // 构建 ECharts 配置项
    buildOption: (data) => {
      if (data.categories.length === 0) {
        return {
          title: {
            text: '暂无成绩数据',
            left: 'center',
            top: 'center',
            textStyle: { color: '#999' },
          },
        }
      }
      return {
        radar: {
          indicator: data.categories.map((name) => ({ name, max: 100 })),
          shape: 'polygon',
          splitArea: {
            areaStyle: {
              color: ['rgba(64,158,255,0.02)', 'rgba(64,158,255,0.05)'],
            },
          },
          axisLine: { lineStyle: { color: 'rgba(0,0,0,0.1)' } },
        },
        series: [
          {
            type: 'radar',
            data: [
              {
                value: data.values,
                name: '成绩',
                areaStyle: { color: 'rgba(64,158,255,0.3)' },
                lineStyle: { color: '#409EFF', width: 2 },
                itemStyle: { color: '#409EFF' },
              },
            ],
          },
        ],
      }
    },
  },
  {
    key: 'duration',
    title: '各科学习时长',
    getData: (profile) => ({
      categories: Object.keys(profile.total_durations || {}),
      values: Object.values(profile.total_durations || {}),
    }),
    buildOption: (data) => {
      if (data.categories.length === 0) {
        return {
          title: {
            text: '暂无学习时长数据',
            left: 'center',
            top: 'center',
            textStyle: { color: '#999' },
          },
        }
      }
      return {
        tooltip: {
          trigger: 'axis',
          formatter: (params) =>
            `${params[0].name}<br/>学习时长：${params[0].value} 小时`,
        },
        grid: { left: 60, right: 20, top: 20, bottom: 30 },
        xAxis: {
          type: 'category',
          data: data.categories,
          axisLabel: { rotate: 15 },
        },
        yAxis: { type: 'value', name: '小时', minInterval: 1 },
        series: [
          {
            name: '学习时长',
            type: 'bar',
            data: data.values,
            itemStyle: {
              color: '#67C23A',
              borderRadius: [4, 4, 0, 0],
            },
            barWidth: '40%',
          },
        ],
      }
    },
  },
  // ===== 🚀 未来扩展示例（取消注释即可启用） =====
  // {
  //   key: 'mistakes',
  //   title: '各科错题分布',
  //   getData: (profile) => {
  //     // 统计各科错题数量（也可由后端直接提供）
  //     const counts = {}
  //     ;(profile.mistakes || []).forEach(m => {
  //       const course = m.course_name || '未分类'
  //       counts[course] = (counts[course] || 0) + 1
  //     })
  //     return {
  //       categories: Object.keys(counts),
  //       values: Object.values(counts),
  //     }
  //   },
  //   buildOption: (data) => {
  //     if (data.categories.length === 0) {
  //       return { title: { text: '暂无错题数据', left: 'center', top: 'center', textStyle: { color: '#999' } } }
  //     }
  //     return {
  //       tooltip: { trigger: 'item', formatter: '{b}: {c} 道 ({d}%)' },
  //       series: [{
  //         type: 'pie',
  //         radius: '50%',
  //         data: data.categories.map((name, i) => ({ name, value: data.values[i] })),
  //         label: { formatter: '{b}: {d}%' },
  //         emphasis: { scale: true },
  //       }],
  //     }
  //   },
  // },
  // {
  //   key: 'trend',
  //   title: '成绩趋势',
  //   getData: (profile) => {
  //     // 假设后端提供 course_trend 字段，按日期序列
  //     const trend = profile.course_trend || { dates: [], series: {} }
  //     return {
  //       dates: trend.dates || [],
  //       series: trend.series || {},
  //     }
  //   },
  //   buildOption: (data) => {
  //     // ... 构建折线图
  //   },
  // },
]

// ---------- 2. 切换状态 ----------
const currentModeIndex = ref(0)
const currentConfig = computed(() => chartConfigs[currentModeIndex.value])
const chartTitle = computed(() => currentConfig.value.title)

const prevChart = () => {
  currentModeIndex.value =
    (currentModeIndex.value - 1 + chartConfigs.length) % chartConfigs.length
  nextTick(() => renderChart())
}
const nextChart = () => {
  currentModeIndex.value = (currentModeIndex.value + 1) % chartConfigs.length
  nextTick(() => renderChart())
}

// ---------- 3. 数据与统计 ----------
const router = useRouter()
const userStore = useUserStore()
const chartRef = ref(null)
let chartInstance = null

const stats = ref([
  { label: '错题总数', value: '--', icon: Document, color: '#409EFF' },
  { label: '平均成绩', value: '--', icon: Star, color: '#67C23A' },
  { label: '学习时长', value: '--', icon: Clock, color: '#E6A23C' },
  { label: '已收录课程', value: '--', icon: TrendCharts, color: '#909399' },
])

const recentMistakes = ref([])
const profileData = ref(null)

const navigateTo = (path) => router.push(path)

// ---------- 4. 加载数据 ----------
const loadData = async () => {
  try {
    const res = await profileApi.getProfile()
    profileData.value = res.data.data

    // 更新统计卡片
    stats.value[0].value = profileData.value.total_mistakes || 0

    const scores = Object.values(profileData.value.latest_scores || {})
    if (scores.length) {
      const avg = scores.reduce((a, b) => a + b, 0) / scores.length
      stats.value[1].value = avg.toFixed(1) + '分'
    } else {
      stats.value[1].value = '暂无'
    }

    const durations = Object.values(profileData.value.total_durations || {})
    if (durations.length) {
      const total = durations.reduce((a, b) => a + b, 0)
      stats.value[2].value = total.toFixed(1) + 'h'
    } else {
      stats.value[2].value = '暂无'
    }

    stats.value[3].value =
      Object.keys(profileData.value.latest_scores || {}).length || 0
    recentMistakes.value = (profileData.value.mistakes || []).slice(0, 5)

    await nextTick()
    renderChart()
  } catch (error) {
    console.error('加载数据失败:', error)
  }
}

// ---------- 5. 渲染图表（通用逻辑，不依赖具体图表） ----------
const renderChart = () => {
  if (!chartRef.value || !profileData.value) return

  const config = currentConfig.value
  // 提取数据
  const data = config.getData(profileData.value)
  // 构建 ECharts 配置
  const option = config.buildOption(data)

  if (!chartInstance) {
    chartInstance = echarts.init(chartRef.value)
  }
  chartInstance.setOption(option, true) // true 表示完全替换，避免残留
  chartInstance.resize()
}

// ---------- 6. 生命周期 ----------
const handleResize = () => chartInstance?.resize()

onMounted(() => {
  loadData()
  window.addEventListener('resize', handleResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
  chartInstance?.dispose()
})
</script>

<style scoped>
.dashboard {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.welcome-section h2 {
  font-size: 24px;
  color: #2c3e50;
}
.welcome-desc {
  color: #909399;
  margin-top: 4px;
}

.stat-cards {
  margin-bottom: 4px;
}
.stat-card {
  display: flex;
  align-items: center;
  padding: 16px 20px;
}
.stat-card :deep(.el-card__body) {
  display: flex;
  align-items: center;
  width: 100%;
  padding: 0;
}
.stat-icon {
  width: 56px;
  height: 56px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  flex-shrink: 0;
  margin-right: 16px;
}
.stat-info {
  flex: 1;
}
.stat-value {
  font-size: 24px;
  font-weight: 700;
  color: #2c3e50;
}
.stat-label {
  font-size: 14px;
  color: #909399;
  margin-top: 2px;
}

.chart-card {
  height: 340px;
}
.chart-card :deep(.el-card__body) {
  height: calc(100% - 56px);
  padding: 16px;
}
.chart-container {
  width: 100%;
  height: 100%;
}

.chart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.chart-nav {
  display: flex;
  gap: 4px;
}
.chart-nav .el-button {
  padding: 4px 8px;
}

.quick-actions {
  height: 340px;
}
.quick-actions :deep(.el-card__body) {
  height: calc(100% - 56px);
  padding: 16px;
  display: flex;
  align-items: center;
}
.action-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  width: 100%;
}
.action-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 16px 8px;
  border-radius: 12px;
  background: #f5f7fa;
  cursor: pointer;
  transition: all 0.3s ease;
  gap: 8px;
}
.action-item:hover {
  background: #e8edf5;
  transform: translateY(-2px);
}
.action-item span {
  font-size: 13px;
  color: #606266;
}

.recent-mistakes {
  margin-top: 4px;
}
.recent-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>