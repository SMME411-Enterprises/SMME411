import { api } from './APIClient';

export const FundingAPI = {
  getApplications: () => api.get<any[]>('/funding/applications'),
  submitApplication: (data: any) => api.post<any>('/funding/apply', data),
  getEligibility: () => api.get<any>('/funding/eligibility'),
  getPassport: () => api.get<any>('/funding/passport'),
  generatePassport: () => api.post<any>('/funding/passport/generate', {})
};
