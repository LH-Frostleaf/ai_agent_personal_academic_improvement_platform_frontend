import request from '@/utils/request'

export const llmApi = {
  // 注意：这个接口返回的是流式数据，不能用普通的 request 封装
  streamExplainMistake(mistakeId) {
    return fetch(`/api/v1/llm/mistake/explain`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify({ mistake_id: mistakeId })
    })
  },

  extractKnowledge(mistakeId) {
    return request.post('/api/v1/llm/knowledge/extract', { mistake_id: mistakeId });
  }
}