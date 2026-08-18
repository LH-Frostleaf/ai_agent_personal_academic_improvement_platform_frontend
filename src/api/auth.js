import request from '@/utils/request'

export const authApi = {
  register(username, password) {
    return request.post('/auth/register', {username, password} )
  },
  login(username, password) {
    const formData = new FormData()
    formData.append('username', username)
    formData.append('password', password)
    return request.post('/auth/login', formData, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    })
  },
  getMe() {
    return request.get('/auth/me')
  },
}