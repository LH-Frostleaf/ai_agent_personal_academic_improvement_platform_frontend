import request from '@/utils/request'

export const profileApi = {
  getProfile() {
    return request.get('/api/v1/profile')
  },
  uploadMistake(screenshot, courseName) {
    const formData = new FormData()
    formData.append('screenshot', screenshot)
    formData.append('course_name', courseName)
    return request.post('/api/v1/mistakes/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  deleteMistake(mistakeId) {
    return request.delete(`/api/v1/mistakes/${mistakeId}`)
  },
  updateProfile(courses) {
    return request.put('/api/v1/profile/update', courses)
  },
  getDailyStats() {
    return request.get('/api/v1/stats/daily')
  },

  getWeeklyStats(weekOffset = 0) {
    return request.get('/api/v1/stats/weekly', {
      params: { week_offset: weekOffset }
    })
  },
}