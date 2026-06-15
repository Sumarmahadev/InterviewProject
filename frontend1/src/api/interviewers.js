import api from './client'
export const interviewersApi = {
  list: (params) =>api.get('/interviewers/', { params }),
  get:  (id)=>api.get(`/interviewers/${id}/`),
  getSlots: (id)=>api.get(`/interviewers/${id}/slots/`),
  myProfile: () =>api.get('/interviewers/me/'),
  createProfile: (data) =>api.post('/interviewers/me/', data),
  updateProfile: (data) =>api.patch('/interviewers/me/', data),
  addAvailability:    (data) =>api.post('/interviewers/availability/', data),
  deleteAvailability: (id)   =>api.delete(`/interviewers/availability/${id}/`),
}
export const subscriptionsApi = {
  get:()=> api.get('/subscriptions/'),
  checkout:()=> api.post('/subscriptions/checkout/'),
  cancel:()=> api.post('/subscriptions/cancel/'),
}