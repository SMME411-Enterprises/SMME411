import { api } from './APIClient';

export const BusinessAPI = {
  getProfile: () => api.get<any>('/business/profile'),
  updateProfile: (data: any) => api.put<any>('/business/profile', data),
  getScore: () => api.get<any>('/business/score'),
  getTimeline: () => api.get<any[]>('/business/timeline'),
  getDNA: () => api.get<any>('/business/dna')
};
