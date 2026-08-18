import request from '@/utils/request'

export const coursesApi = {
  getCourseList() {
    return request.get('/api/v1/courses/list')
  },
}