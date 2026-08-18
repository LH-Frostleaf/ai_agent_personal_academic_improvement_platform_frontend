<template>
  <div class="resources-page">
    <!-- 页面标题 -->
    <div class="page-header">
      <h2>💡 资源推荐</h2>
      <p class="header-desc">按学科查找学习资源，帮助巩固薄弱知识点</p>
    </div>

    <!-- 三栏布局 -->
    <el-row :gutter="20" class="resource-layout">
      <!-- 左栏：学科列表 -->
      <el-col :span="6">
        <el-card shadow="hover" class="subject-card">
          <template #header>
            <span>📚 学科</span>
          </template>
          <div
            v-for="subject in subjects"
            :key="subject.id"
            class="subject-item"
            :class="{ active: selectedSubject?.id === subject.id }"
            @click="selectSubject(subject)"
          >
            <span>{{ subject.name }}</span>
          </div>
          <el-empty v-if="subjects.length === 0" description="暂无学科" :image-size="60" />
        </el-card>
      </el-col>

      <!-- 中栏：知识点列表 -->
      <el-col :span="8">
        <el-card shadow="hover" class="kp-card">
          <template #header>
            <span>📖 知识点</span>
            <span v-if="selectedSubject" style="color: #909399; font-size: 14px;">
              {{ selectedSubject.name }}
            </span>
          </template>
          <div
            v-for="kp in knowledgePoints"
            :key="kp.id"
            class="kp-item"
            :class="{ active: selectedKp?.kp_id === kp.kp_id }"
            @click="selectKnowledgePoint(kp)"
          >
            <span>{{ kp.name }}</span>
            <el-tag v-if="kp.description" size="small" type="info" style="margin-left: 8px;">
              简介
            </el-tag>
          </div>
          <el-empty
            v-if="knowledgePoints.length === 0 && selectedSubject"
            description="该学科暂无知识点"
            :image-size="60"
          />
          <el-empty
            v-else-if="!selectedSubject"
            description="请先选择学科"
            :image-size="80"
          />
        </el-card>
      </el-col>

      <!-- 右栏：资源列表 -->
      <el-col :span="10">
        <el-card shadow="hover" class="resource-card">
          <template #header>
            <span>📦 学习资源</span>
            <span v-if="selectedKp" style="color: #409EFF; font-size: 14px;">
              {{ selectedKp.name }}
            </span>
          </template>

          <!-- 诊断跳转提示 -->
          <el-alert
            v-if="fromDiagnosis && selectedKp"
            title="📌 来自诊断报告推荐"
            type="info"
            :closable="false"
            style="margin-bottom: 16px;"
          />

          <div v-if="resources.length > 0" class="resource-list">
            <div v-for="resource in resources" :key="resource.id" class="resource-item">
              <div class="resource-header">
                <el-tag :type="getTypeColor(resource.type)" size="small">
                  {{ getTypeLabel(resource.type) }}
                </el-tag>
                <span class="resource-difficulty">
                  难度：{{ '⭐'.repeat(resource.difficulty) }}{{ '☆'.repeat(5 - resource.difficulty) }}
                </span>
              </div>
              <h4 class="resource-title">{{ resource.title }}</h4>
              <p class="resource-desc">{{ resource.description || '暂无简介' }}</p>
              <div class="resource-footer">
                <span class="resource-source" v-if="resource.source">来源：{{ resource.source }}</span>
                <el-button
                  type="primary"
                  text
                  @click="openResource(resource.url)"
                  :disabled="!resource.url"
                >
                  <el-icon><Link /></el-icon> 查看资源
                </el-button>
              </div>
            </div>
          </div>
          <el-empty
            v-else-if="selectedKp"
            description="该知识点暂无推荐资源"
            :image-size="80"
          />
          <el-empty
            v-else
            description="请选择知识点查看资源"
            :image-size="100"
          />
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Link } from '@element-plus/icons-vue'
import { resourcesApi } from '@/api/resources'

const route = useRoute()
const router = useRouter()
const loading = ref(false)

// 数据
const subjects = ref([])
const selectedSubject = ref(null)
const knowledgePoints = ref([])
const selectedKp = ref(null)
const resources = ref([])
const fromDiagnosis = ref(false)

// 加载学科
const loadSubjects = async () => {
  try {
    const res = await resourcesApi.getSubjects()
    subjects.value = res.data.data || []
    if (subjects.value.length > 0) {
      // 如果有 kp_id 参数，先匹配学科
      if (route.query.kp_id) {
        await matchSubjectByKp(route.query.kp_id)
      } else {
        selectedSubject.value = subjects.value[0]
        await loadKnowledgePoints(selectedSubject.value.id)
      }
    }
  } catch (error) {
    console.error('加载学科失败:', error)
  }
}

// 匹配学科
const matchSubjectByKp = async (kpId) => {
  try {
    const res = await resourcesApi.searchKnowledgePoints(kpId)
    const found = res.data.data?.[0]
    if (found && found.subject) {
      const subject = subjects.value.find(s => s.name === found.subject)
      if (subject) {
        selectedSubject.value = subject
        await loadKnowledgePoints(subject.id)
        // 选中该知识点
        const kp = knowledgePoints.value.find(k => k.kp_id === kpId)
        if (kp) {
          selectedKp.value = kp
          fromDiagnosis.value = true
          await loadResources(kp.kp_id)
        }
      }
    }
  } catch (error) {
    console.warn('匹配学科失败:', error)
  }
}

// 加载知识点
const loadKnowledgePoints = async (subjectId) => {
  try {
    const res = await resourcesApi.getKnowledgePoints(subjectId)
    knowledgePoints.value = res.data.data || []
    // 清除选中
    selectedKp.value = null
    resources.value = []
    // 如果有 kp_id 参数，尝试匹配
    if (route.query.kp_id) {
      const matched = knowledgePoints.value.find(k => k.kp_id === route.query.kp_id)
      if (matched) {
        selectedKp.value = matched
        fromDiagnosis.value = true
        await loadResources(matched.kp_id)
      }
    }
  } catch (error) {
    console.error('加载知识点失败:', error)
  }
}

// 加载资源
const loadResources = async (kpId) => {
  try {
    const res = await resourcesApi.getResources(kpId)
    resources.value = res.data.data.resources || []
    if (resources.value.length === 0) {
      ElMessage.info('该知识点暂无推荐资源')
    }
  } catch (error) {
    console.error('加载资源失败:', error)
  }
}

// 选择学科
const selectSubject = (subject) => {
  selectedSubject.value = subject
  loadKnowledgePoints(subject.id)
  // 清除 URL 参数
  router.replace({ query: {} })
}

// 选择知识点
const selectKnowledgePoint = (kp) => {
  selectedKp.value = kp
  loadResources(kp.kp_id)
  fromDiagnosis.value = false
}

// 打开资源
const openResource = (url) => {
  if (url) {
    window.open(url, '_blank')
  } else {
    ElMessage.warning('该资源暂无链接')
  }
}

// 工具函数
const getTypeLabel = (type) => {
  const map = {
    video: '视频',
    article: '文章',
    exercise: '习题',
    course: '课程'
  }
  return map[type] || type
}

const getTypeColor = (type) => {
  const map = {
    video: 'danger',
    article: 'primary',
    exercise: 'success',
    course: 'warning'
  }
  return map[type] || 'info'
}

// 生命周期
onMounted(() => {
  loadSubjects()
})
</script>

<style scoped>
.resources-page {
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.page-header h2 {
  font-size: 22px;
  color: #2c3e50;
  margin-bottom: 4px;
}

.header-desc {
  color: #909399;
  font-size: 14px;
}

.resource-layout {
  flex: 1;
  height: calc(100% - 60px);
}

.subject-card,
.kp-card,
.resource-card {
  height: 100%;
}

.subject-card :deep(.el-card__body),
.kp-card :deep(.el-card__body),
.resource-card :deep(.el-card__body) {
  height: calc(100% - 56px);
  overflow-y: auto;
  padding: 8px 0;
}

.subject-item {
  padding: 12px 20px;
  cursor: pointer;
  transition: all 0.2s;
  border-left: 3px solid transparent;
}

.subject-item:hover {
  background: #f5f7fa;
}

.subject-item.active {
  background: #ecf5ff;
  border-left-color: #409EFF;
  color: #409EFF;
  font-weight: 600;
}

.kp-item {
  padding: 10px 20px;
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  border-left: 3px solid transparent;
}

.kp-item:hover {
  background: #f5f7fa;
}

.kp-item.active {
  background: #ecf5ff;
  border-left-color: #409EFF;
  color: #409EFF;
  font-weight: 600;
}

.resource-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.resource-item {
  padding: 16px;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  transition: all 0.2s;
}

.resource-item:hover {
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
}

.resource-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}

.resource-title {
  font-size: 16px;
  color: #2c3e50;
  margin: 6px 0;
}

.resource-desc {
  color: #909399;
  font-size: 14px;
  margin: 4px 0 12px;
}

.resource-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.resource-source {
  color: #909399;
  font-size: 13px;
}

.resource-difficulty {
  font-size: 13px;
  color: #909399;
}

:deep(.el-card__header) {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>