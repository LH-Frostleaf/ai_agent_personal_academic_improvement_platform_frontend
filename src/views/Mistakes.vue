<template>
  <div class="mistakes-page">
    <!-- 主体：左侧上传/查看区 + 中间解析区 -->
    <el-row :gutter="20" class="main-content">
      <!-- 左侧：上传/查看错题 -->
      <el-col :span="12">
        <el-card class="upload-card" shadow="hover">
          <template #header>
            <div class="card-header">
              <span>{{ selectedMistake ? '📖 错题详情' : '📷 上传错题' }}</span>
              <el-button
                v-if="selectedMistake"
                text
                type="primary"
                @click="clearSelection"
              >
                <el-icon><Back /></el-icon> 返回上传
              </el-button>
            </div>
          </template>

          <!-- 上传模式 -->
          <template v-if="!selectedMistake">
            <el-form label-width="80px">
              <el-form-item label="所属课程">
                <el-select
                  v-model="uploadForm.courseName"
                  placeholder="请选择课程"
                  clearable
                  style="width: 100%"
                  :loading="courseLoading"
                >
                  <el-option
                    v-for="item in courseOptions"
                    :key="item"
                    :label="item"
                    :value="item"
                  />
                </el-select>
              </el-form-item>

              <el-form-item label="错题截图">
                <el-upload
                  ref="uploadRef"
                  :auto-upload="false"
                  :limit="1"
                  accept="image/*"
                  :on-change="handleFileChange"
                  :on-remove="handleRemove"
                  list-type="picture"
                >
                  <el-button type="primary"><el-icon><UploadFilled /></el-icon> 选择图片</el-button>
                  <template #tip>
                    <div class="el-upload__tip">支持 jpg/png/bmp 格式，单张不超过 10MB</div>
                  </template>
                </el-upload>
              </el-form-item>

              <el-form-item>
                <el-button
                  type="primary"
                  :loading="uploading"
                  @click="handleUpload"
                  :disabled="!canUpload"
                >
                  <el-icon><Upload /></el-icon> 提交解析
                </el-button>
              </el-form-item>

              <el-divider v-if="ocrResult">识别结果</el-divider>
              <el-input
                v-if="ocrResult"
                v-model="ocrResult"
                type="textarea"
                :rows="4"
                readonly
              />
            </el-form>
          </template>

          <!-- 查看模式 -->
          <template v-else>
            <div class="mistake-detail">
              <div class="detail-item">
                <span class="label">课程：</span>
                <span class="value">{{ selectedMistake.course_name }}</span>
              </div>

              <!-- ✅ 知识点展示区域 -->
              <div class="detail-item">
                <span class="label">关联知识点：</span>
                <div v-if="selectedMistake.knowledge_points && selectedMistake.knowledge_points.length" class="knowledge-tags">
                  <el-tag
                    v-for="kp in selectedMistake.knowledge_points"
                    :key="kp.kp_id"
                    size="small"
                    type="primary"
                    style="margin-right: 6px; margin-bottom: 4px;"
                  >
                    {{ kp.name }} ({{ (kp.confidence * 100).toFixed(0) }}%)
                  </el-tag>
                </div>
                <div v-else class="knowledge-placeholder">
                  <span style="color: #909399; font-size: 14px; margin-right: 12px;">暂未提取</span>
                  <el-button
                    size="small"
                    type="primary"
                    plain
                    :loading="extractingKnowledge"
                    @click="handleManualExtract"
                  >
                    提取知识点
                  </el-button>
                </div>
              </div>

              <div class="detail-item">
                <span class="label">OCR 文字：</span>
                <el-input
                  v-model="selectedMistake.ocr_text"
                  type="textarea"
                  :rows="8"
                  readonly
                />
              </div>
              <div class="detail-item">
                <span class="label">上传时间：</span>
                <span class="value">{{ formatDate(selectedMistake.created_at) }}</span>
              </div>
            </div>
          </template>
        </el-card>
      </el-col>

      <!-- 中间：错题解析 -->
      <el-col :span="12">
        <el-card class="analysis-card" shadow="hover">
          <template #header>
            <div class="analysis-header">
              <span>🧠 错题解析</span>
              <div class="analysis-actions">
                <el-button
                  v-if="selectedMistake"
                  type="primary"
                  size="small"
                  :loading="isAnalyzing"
                  @click="handleAnalyze"
                >
                  {{ isAnalyzing ? '解析中...' : '开始解析' }}
                </el-button>
                <el-button
                  type="primary"
                  text
                  @click="drawerVisible = true"
                >
                  <el-icon><List /></el-icon> 错题列表
                </el-button>
              </div>
            </div>
          </template>

          <!-- 解析内容展示 -->
          <div v-if="selectedMistake" class="analysis-content">
            <!-- 有解析结果时展示 -->
            <div v-if="analysisResult" class="analysis-result">
              <el-input
                v-model="analysisResult"
                type="textarea"
                :rows="12"
                readonly
              />
            </div>
            <!-- 正在解析时显示骨架屏 -->
            <div v-else-if="isAnalyzing" class="analysis-loading">
              <el-skeleton :rows="8" animated />
            </div>
            <!-- 未解析时显示占位 -->
            <div v-else class="analysis-placeholder">
              <el-empty description="点击「开始解析」获取AI讲解" :image-size="80" />
            </div>
          </div>
          <!-- 未选择错题时显示 -->
          <div v-else class="analysis-placeholder">
            <el-empty description="请从右侧列表选择一道错题" :image-size="120" />
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 错题列表抽屉 -->
    <el-drawer
      v-model="drawerVisible"
      title="📚 错题列表"
      direction="rtl"
      size="400px"
      destroy-on-close
    >
      <div class="drawer-content">
        <el-table
          :data="mistakes"
          style="width:100%"
          v-loading="loading"
          highlight-current-row
          @row-click="handleSelectMistake"
        >
          <el-table-column prop="course_name" label="课程" width="100" />
          <el-table-column prop="ocr_text" label="内容" min-width="150">
            <template #default="{ row }">
              <span class="ellipsis-text">{{ row.ocr_text }}</span>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="80">
            <template #default="{ row }">
              <el-button
                type="danger"
                text
                size="small"
                @click.stop="handleDelete(row.id)"
              >
                <el-icon><Delete /></el-icon>
              </el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-empty
          v-if="!loading && mistakes.length === 0"
          description="还没有错题"
          :image-size="100"
        />
      </div>
    </el-drawer>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  UploadFilled,
  Upload,
  Delete,
  List,
  Back,
} from '@element-plus/icons-vue'
import { profileApi } from '@/api/profile'
import { coursesApi } from '@/api/courses'
import { llmApi } from '@/api/llm'

// ===== 基础数据 =====
const uploadRef = ref(null)
const uploading = ref(false)
const loading = ref(false)
const courseLoading = ref(false)
const mistakes = ref([])
const totalCount = ref(0)
const courseOptions = ref([])
const drawerVisible = ref(false)

// ===== 上传表单 =====
const uploadForm = ref({ courseName: '', file: null })
const ocrResult = ref('')
const canUpload = computed(() => uploadForm.value.courseName && uploadForm.value.file)

// ===== 选中的错题 =====
const selectedMistake = ref(null)

// ===== AI 解析相关 =====
const isAnalyzing = ref(false)
const analysisResult = ref('')
const extractingKnowledge = ref(false)

// ===== 加载课程列表 =====
const loadCourses = async () => {
  courseLoading.value = true
  try {
    const res = await coursesApi.getCourseList()
    courseOptions.value = res.data.data || []
  } catch {
    courseOptions.value = ['高等数学', '大学英语', '数据结构', '算法']
  } finally {
    courseLoading.value = false
  }
}

// ===== 上传相关 =====
const handleFileChange = (file) => {
  uploadForm.value.file = file.raw
  ocrResult.value = ''
}

const handleRemove = () => {
  uploadForm.value.file = null
  ocrResult.value = ''
}

const handleUpload = async () => {
  if (!canUpload.value) return
  uploading.value = true
  try {
    const res = await profileApi.uploadMistake(uploadForm.value.file, uploadForm.value.courseName)
    const newMistake = res.data.data.mistake

    // 先设置基本数据
    selectedMistake.value = {
      id: newMistake.id,
      course_name: newMistake.course_name,
      ocr_text: newMistake.ocr_text,
      created_at: newMistake.created_at,
      knowledge_points: []
    }

    // 然后调用提取（异步，不阻塞 UI）
    try {
      const extractRes = await llmApi.extractKnowledge(newMistake.id)
      const kps = extractRes.data.data?.knowledge_points || []
      selectedMistake.value.knowledge_points = kps
      if (kps.length) {
        ElMessage.success(`✅ 已识别 ${kps.length} 个知识点`)
      } else {
        ElMessage.info('未识别到明确知识点，可手动提取')
      }
    } catch (extractError) {
      console.warn('知识点提取失败:', extractError)
      ElMessage.warning('知识点提取失败，可点击"提取知识点"按钮重试')
    }

    analysisResult.value = ''
    ElMessage.success(res.data.message || '上传成功！')

    // 清空上传表单
    uploadForm.value.courseName = ''
    uploadForm.value.file = null
    uploadRef.value?.clearFiles()

    // 最后刷新列表，但不要覆盖选中的知识点（如果后端已经存入，列表也会更新）
    await loadMistakes()
    // 但 loadMistakes 可能会把 selectedMistake 替换成列表中的对象，我们需要重新设置知识点
    // 更好的做法：从列表中找到刚才的错题，保留知识点
    const updated = mistakes.value.find(m => m.id === newMistake.id)
    if (updated && updated.knowledge_points) {
      selectedMistake.value.knowledge_points = updated.knowledge_points
    } else if (selectedMistake.value.knowledge_points.length) {
      // 如果列表中没有知识点，但我们已经有了，则强制更新列表中的对应项
      const idx = mistakes.value.findIndex(m => m.id === newMistake.id)
      if (idx !== -1) {
        mistakes.value[idx].knowledge_points = selectedMistake.value.knowledge_points
      }
    }
  } finally {
    uploading.value = false
  }
}

// ===== 手动提取知识点 =====
const handleManualExtract = async () => {
  if (!selectedMistake.value) return
  extractingKnowledge.value = true
  try {
    const res = await llmApi.extractKnowledge(selectedMistake.value.id)
    const kps = res.data.data?.knowledge_points || []
    selectedMistake.value.knowledge_points = kps

    // 同步更新列表中的对应项
    const idx = mistakes.value.findIndex(m => m.id === selectedMistake.value.id)
    if (idx !== -1) {
      mistakes.value[idx] = { ...mistakes.value[idx], knowledge_points: kps }
    }

    if (kps.length) {
      ElMessage.success(`✅ 已识别 ${kps.length} 个知识点`)
    } else {
      ElMessage.info('未识别到明确知识点')
    }
  } catch (error) {
    ElMessage.info('知识点提取失败，请稍后重试')
  } finally {
    extractingKnowledge.value = false
  }
}

// ===== 错题列表 =====
const loadMistakes = async () => {
  loading.value = true
  try {
    const res = await profileApi.getProfile()
    mistakes.value = res.data.data.mistakes || []
    totalCount.value = res.data.data.total_mistakes || 0

    // ✅ 如果当前有选中的错题，从更新后的列表中同步 knowledge_points
    if (selectedMistake.value) {
      const updated = mistakes.value.find(m => m.id === selectedMistake.value.id)
      if (updated) {
        // 保留原选中的 knowledge_points（因为列表可能还没包含最新的）
        // 但若列表中有更新的值（比如刚删除后又重新加载），以列表为准
        // 更安全：仅当列表中的 knowledge_points 非空时才覆盖
        if (updated.knowledge_points && updated.knowledge_points.length) {
          selectedMistake.value.knowledge_points = updated.knowledge_points
        }
      } else {
        // 如果选中的错题已被删除，清除选中
        selectedMistake.value = null
      }
    }
  } finally {
    loading.value = false
  }
}

// ===== 选择错题 =====
const handleSelectMistake = (row) => {
  // 确保 knowledge_points 存在
  if (!row.knowledge_points) {
    row.knowledge_points = []
  }
  selectedMistake.value = row
  drawerVisible.value = false
  analysisResult.value = ''
}

// ===== 清除选择（返回上传） =====
const clearSelection = () => {
  selectedMistake.value = null
  analysisResult.value = ''
}

// ===== 删除错题 =====
const handleDelete = (id) => {
  ElMessageBox.confirm('确定要删除这条错题吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      try {
        await profileApi.deleteMistake(id)
        ElMessage.success('删除成功')
        if (selectedMistake.value?.id === id) {
          selectedMistake.value = null
          analysisResult.value = ''
        }
        await loadMistakes()
      } catch (error) {
        // 错误由拦截器处理
      }
    })
    .catch(() => {})
}

// ===== AI 解析 =====
const handleAnalyze = async () => {
  if (!selectedMistake.value) return
  if (isAnalyzing.value) return

  isAnalyzing.value = true
  analysisResult.value = ''

  try {
    const response = await llmApi.streamExplainMistake(selectedMistake.value.id)
    const reader = response.body.getReader()
    const decoder = new TextDecoder('utf-8')

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      const chunk = decoder.decode(value)
      analysisResult.value += chunk
    }
  } catch (error) {
    console.error('解析失败:', error)
    analysisResult.value = '解析失败，请稍后重试。'
  } finally {
    isAnalyzing.value = false
  }
}

// ===== 监听错题切换，重置解析状态 =====
watch(selectedMistake, (newVal) => {
  if (newVal) {
    analysisResult.value = ''
  }
})

// ===== 工具函数 =====
const formatDate = (dateStr) => {
  if (!dateStr) return '--'
  const d = new Date(dateStr)
  return d.toLocaleString('zh-CN')
}

// ===== 生命周期 =====
onMounted(() => {
  loadCourses()
  loadMistakes()
})
</script>

<style scoped>
.mistakes-page {
  height: 100%;
}

.main-content {
  height: 100%;
}

.upload-card,
.analysis-card {
  height: 100%;
}

.upload-card :deep(.el-card__body),
.analysis-card :deep(.el-card__body) {
  height: calc(100% - 56px);
  overflow-y: auto;
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.analysis-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.analysis-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.mistake-detail {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.detail-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.detail-item .label {
  font-weight: 600;
  color: #606266;
}

.detail-item .value {
  color: #2c3e50;
}

/* ✅ 新增知识点样式 */
.knowledge-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 4px;
}

.knowledge-placeholder {
  display: flex;
  align-items: center;
  margin-top: 4px;
}

.analysis-content {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.analysis-result {
  flex: 1;
}
.analysis-result :deep(.el-textarea__inner) {
  font-family: 'Courier New', monospace;
  font-size: 14px;
  line-height: 1.8;
}

.analysis-loading {
  flex: 1;
  padding: 20px 0;
}

.analysis-placeholder {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
}

.drawer-content {
  height: 100%;
  overflow-y: auto;
}

.ellipsis-text {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 100%;
}

:deep(.el-table__row) {
  cursor: pointer;
}
</style>