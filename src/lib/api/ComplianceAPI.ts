import { api } from './APIClient';

export const ComplianceAPI = {
  getStatus: () => api.get<any>('/compliance/status'),
  verifyCIPC: () => api.post<any>('/compliance/verify/cipc', {}),
  verifyTax: () => api.post<any>('/compliance/verify/tax', {}),
  verifyBank: () => api.post<any>('/compliance/verify/bank', {}),
  getCertificates: () => api.get<any[]>('/compliance/certificates')
};
