import api from './client'

export const bookingsApi = {
  list:           (params) => api.get('/bookings/', { params }),
  get:            (id)     => api.get(`/bookings/${id}/`),
  create:         (data)   => api.post('/bookings/', data),
  updateStatus:   (id, status) => api.patch(`/bookings/${id}/`, { status }),
  cancel:         (id)     => api.delete(`/bookings/${id}/`),
  getStreamToken: (id)     => api.post(`/bookings/${id}/stream-token/`),
  getCallSession: (id)     => api.get(`/calls/${id}/`),
}

export const feedbackApi = {
  get:               (bookingId)       => api.get(`/feedback/booking/${bookingId}/`),
  submit:            (bookingId, data) => api.post(`/feedback/booking/${bookingId}/`, data),
  generateQuestions: (data)            => api.post('/feedback/generate-questions/', data),
  getAnswer:         (data)            => api.post('/feedback/get-answer/', data),
}

export const paymentsApi = {
  earnings:    ()     => api.get('/payments/earnings/'),
  withdrawals: ()     => api.get('/payments/withdrawals/'),
  withdraw:    (data) => api.post('/payments/withdrawals/', data),
  dashboard:   ()     => api.get('/payments/dashboard/'),
}

export const sessionApi = {
  status: () => api.get('/bookings/session-status/'),
}