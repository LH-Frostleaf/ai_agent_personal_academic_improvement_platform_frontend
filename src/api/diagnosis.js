import request from '@/utils/request'

export const diagnosisApi = {
  generate() {
    return request.post('/api/v1/diagnosis/generate')
  },
  getLatest() {
    return request.get('/api/v1/diagnosis/latest')
  }
}