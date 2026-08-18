import request from '@/utils/request'

export const resourcesApi = {
  getSubjects() {
    return request.get('/api/v1/resources/subjects')
  },
  getKnowledgePoints(subjectId) {
    return request.get('/api/v1/resources/knowledge-points', {
      params: { subject_id: subjectId }
    })
  },
  getResources(kpId) {
    return request.get('/api/v1/resources/resources', {
      params: { kp_id: kpId }
    })
  },
  getBatchResources(kpIds) {
    return request.get('/api/v1/resources/batch-resources', {
      params: { kp_ids: kpIds.join(',') }
    })
  },
  searchKnowledgePoints(keyword) {
    return request.get('/api/v1/resources/search', {
      params: { keyword }
    })
  }
}