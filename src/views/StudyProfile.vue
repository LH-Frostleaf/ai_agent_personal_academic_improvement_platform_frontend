<template>
  <div class="study-profile">
    <!-- ========== 第一部分：成绩和总时长统计表 ========== -->
    <el-card shadow="hover" class="profile-card">
      <template #header>
        <div class="profile-header">
          <span>📊 各科目成绩及学习总时长</span>
          <div class="header-actions">
            <el-button type="primary" @click="openEditDialog">
              <el-icon><Edit /></el-icon> 更新
            </el-button>
          </div>
        </div>
      </template>

      <!-- 统计表格 -->
      <el-table :data="summaryTableData" style="width:100%" v-loading="summaryLoading">
        <el-table-column prop="course_name" label="课程名称" width="150" />
        <el-table-column prop="latest_score" label="最近成绩" width="120">
          <template #default="{ row }">
            {{ row.latest_score !== null && row.latest_score !== undefined ? row.latest_score + '分' : '暂无' }}
          </template>
        </el-table-column>
        <el-table-column prop="total_duration" label="总学习时长（小时）">
          <template #default="{ row }">
            {{ row.total_duration ? row.total_duration.toFixed(1) : '0.0' }}h
          </template>
        </el-table-column>
      </el-table>
      <el-empty v-if="summaryTableData.length === 0 && !summaryLoading" description="暂无学习数据" :image-size="80" />
    </el-card>

    <!-- ========== 编辑弹窗（原有的录入功能） ========== -->
    <el-dialog
      v-model="editDialogVisible"
      title="📝 编辑学习情况"
      width="700px"
      destroy-on-close
    >
      <div class="edit-content">
        <div class="course-list">
          <div v-for="(item, index) in editCourses" :key="index" class="course-row">
            <el-select
              v-model="item.course_name"
              placeholder="请选择课程"
              clearable
              class="course-name"
              :loading="courseLoading"
            >
              <el-option
                v-for="course in courseOptions"
                :key="course"
                :label="course"
                :value="course"
              />
            </el-select>
            <el-input-number
              v-model="item.score"
              :min="0"
              :max="100"
              placeholder="成绩"
              class="course-score"
            />
            <el-input-number
              v-model="item.study_duration"
              :min="0"
              :precision="1"
              :step="0.5"
              placeholder="学习时长(h)"
              class="course-duration"
            />
            <el-button type="danger" text @click="removeEditCourse(index)">
              <el-icon><Delete /></el-icon>
            </el-button>
          </div>
          <el-button text @click="addEditCourse" class="add-btn">
            <el-icon><Plus /></el-icon> 添加课程
          </el-button>
        </div>
      </div>
      <template #footer>
        <el-button @click="editDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSave">
          <el-icon><Check /></el-icon> 保存
        </el-button>
      </template>
    </el-dialog>

    <!-- ========== 第二部分：今日学习详情 ========== -->
    <el-row :gutter="20" style="margin-top: 20px">
      <el-col :span="12">
        <el-card shadow="hover" class="stats-card">
          <template #header>
            <span>📅 今日学习时长（{{ todayDate }}）</span>
          </template>
          <el-table :data="todayData" style="width:100%" v-loading="todayLoading" max-height="300">
            <el-table-column prop="course_name" label="课程名称" width="150" />
            <el-table-column prop="today_duration" label="今日学习时长">
              <template #default="{ row }">
                {{ row.today_duration ? row.today_duration.toFixed(1) : '0.0' }}h
              </template>
            </el-table-column>
            <el-table-column prop="latest_score" label="最近成绩">
              <template #default="{ row }">
                {{ row.latest_score !== null && row.latest_score !== undefined ? row.latest_score + '分' : '暂无' }}
              </template>
            </el-table-column>
          </el-table>
          <el-empty v-if="todayData.length === 0 && !todayLoading" description="今日暂无学习记录" :image-size="80" />
        </el-card>
      </el-col>

      <!-- ========== 第三部分：本周学习详情（可切换周） ========== -->
      <el-col :span="12">
        <el-card shadow="hover" class="stats-card">
          <template #header>
            <div class="weekly-header">
              <span>📆 本周学习时长</span>
              <div class="weekly-nav">
                <span class="weekly-range">{{ weeklyDateRange }}</span>
                <el-button text @click="prevWeek">
                  <el-icon><ArrowLeft /></el-icon>
                </el-button>
                <el-button text @click="nextWeek" :disabled="weeklyOffset >= 0">
                  <el-icon><ArrowRight /></el-icon>
                </el-button>
                <el-button text @click="resetWeek" :disabled="weeklyOffset === 0">
                  <el-icon><Refresh /></el-icon>
                </el-button>
              </div>
            </div>
          </template>
          <el-table :data="weeklyData" style="width:100%" v-loading="weeklyLoading" max-height="300">
            <el-table-column prop="course_name" label="课程名称" width="150" />
            <el-table-column prop="weekly_duration" label="本周学习时长">
              <template #default="{ row }">
                {{ row.weekly_duration ? row.weekly_duration.toFixed(1) : '0.0' }}h
              </template>
            </el-table-column>
          </el-table>
          <el-empty v-if="weeklyData.length === 0 && !weeklyLoading" description="本周暂无学习记录" :image-size="80" />
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { Check, Delete, Plus, Edit, ArrowLeft, ArrowRight, Refresh } from '@element-plus/icons-vue'
import { profileApi } from '@/api/profile'
import { coursesApi } from '@/api/courses'

// ===== 数据 =====
const courseOptions = ref([])
const courseLoading = ref(false)

// ===== 第一部分：汇总表 =====
const summaryLoading = ref(false)
const summaryTableData = ref([])

// ===== 编辑弹窗 =====
const editDialogVisible = ref(false)
const saving = ref(false)
const editCourses = ref([])

// ===== 今日数据 =====
const todayLoading = ref(false)
const todayData = ref([])
const todayDate = ref('')

// ===== 周数据 =====
const weeklyLoading = ref(false)
const weeklyData = ref([])
const weeklyOffset = ref(0)
const weeklyDateRange = ref('')

// ===== 辅助函数 =====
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

// ===== 1. 加载汇总表 =====
const loadSummary = async () => {
  summaryLoading.value = true
  try {
    const res = await profileApi.getProfile()
    const data = res.data.data
    const scores = data.latest_scores || {}
    const durations = data.total_durations || {}
    
    const allCourses = new Set([...Object.keys(scores), ...Object.keys(durations)])
    summaryTableData.value = Array.from(allCourses).map(name => ({
      course_name: name,
      latest_score: scores[name] ?? null,
      total_duration: durations[name] ?? 0
    }))
  } catch (error) {
    console.error('加载汇总数据失败:', error)
  } finally {
    summaryLoading.value = false
  }
}

// ===== 2. 编辑功能 =====
const openEditDialog = () => {
  // 从汇总数据初始化编辑表单（但初始为空，用户自行添加）
  editCourses.value = [{ course_name: '', score: null, study_duration: null }]
  editDialogVisible.value = true
}

const addEditCourse = () => {
  editCourses.value.push({ course_name: '', score: null, study_duration: null })
}

const removeEditCourse = (index) => {
  editCourses.value.splice(index, 1)
}

const handleSave = async () => {
  const validCourses = editCourses.value.filter(c => c.course_name && c.course_name.trim() !== '')
  if (validCourses.length === 0) {
    ElMessage.warning('请至少添加一门课程')
    return
  }
  saving.value = true
  try {
    await profileApi.updateProfile(validCourses)
    ElMessage.success('学习情况保存成功！')
    editDialogVisible.value = false
    // 刷新所有数据
    await Promise.all([
      loadSummary(),
      loadTodayStats(),
      loadWeeklyStats()
    ])
  } finally {
    saving.value = false
  }
}

// ===== 3. 今日统计 =====
const loadTodayStats = async () => {
  todayLoading.value = true
  try {
    const res = await profileApi.getDailyStats()
    const data = res.data.data
    todayDate.value = data.date
    todayData.value = data.courses || []
  } catch (error) {
    console.error('加载今日数据失败:', error)
  } finally {
    todayLoading.value = false
  }
}

// ===== 4. 周统计 =====
const loadWeeklyStats = async () => {
  weeklyLoading.value = true
  try {
    const res = await profileApi.getWeeklyStats(weeklyOffset.value)
    const data = res.data.data
    weeklyDateRange.value = `${data.start_date} ~ ${data.end_date}`
    const durations = data.durations || {}
    weeklyData.value = Object.keys(durations).map(name => ({
      course_name: name,
      weekly_duration: durations[name] || 0
    }))
  } catch (error) {
    console.error('加载周数据失败:', error)
  } finally {
    weeklyLoading.value = false
  }
}

// ===== 周导航 =====
const prevWeek = () => {
  if (weeklyOffset.value > -6) {
    weeklyOffset.value -= 1
    loadWeeklyStats()
  } else {
    ElMessage.info('最多查看前6周')
  }
}

const nextWeek = () => {
  if (weeklyOffset.value < 0) {
    weeklyOffset.value += 1
    loadWeeklyStats()
  }
}

const resetWeek = () => {
  if (weeklyOffset.value !== 0) {
    weeklyOffset.value = 0
    loadWeeklyStats()
  }
}

// ===== 生命周期 =====
onMounted(() => {
  loadCourses()
  loadSummary()
  loadTodayStats()
  loadWeeklyStats()
})
</script>

<style scoped>
.study-profile {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.profile-card {
  margin-bottom: 0;
}

.profile-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.header-actions {
  display: flex;
  gap: 8px;
}

.stats-card {
  height: 100%;
}
.stats-card :deep(.el-card__body) {
  padding: 16px;
}

.weekly-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.weekly-range {
  font-size: 13px;
  color: #909399;
}
.weekly-nav {
  display: flex;
  align-items: center;
  gap: 2px;
}
.weekly-nav .el-button {
  padding: 4px 8px;
}

.edit-content {
  max-height: 400px;
  overflow-y: auto;
}
.course-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.course-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background: #f5f7fa;
  border-radius: 8px;
}
.course-name {
  flex: 2;
  min-width: 140px;
}
.course-score {
  flex: 1;
}
.course-duration {
  flex: 1.2;
}
.add-btn {
  align-self: flex-start;
  margin-top: 4px;
}
:deep(.el-input-number) {
  width: 100%;
}
</style>