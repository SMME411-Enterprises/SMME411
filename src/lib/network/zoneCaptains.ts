// src/lib/network/zoneCaptains.ts
//
// HomePortal.tsx's handleCaptainSubmit used to only call
// setZoneCaptainStatus('applied') on local state with no backend call at
// all -- the application vanished on reload. This is a thin client over
// the real backend/routes/zone-captains.js endpoints (real
// zone_captain_applications table).

import { api } from '../api/APIClient';

export type ZoneCaptainStatus = 'none' | 'applied' | 'approved';

export interface ZoneCaptainApplication {
  ward: string;
  coverage_estimate: number;
  status: 'pending' | 'approved' | 'rejected';
}

export interface ZoneCaptainSubmitResult {
  success: boolean;
  application?: ZoneCaptainApplication;
  error?: string;
}

function toUiStatus(status: ZoneCaptainApplication['status'] | undefined): ZoneCaptainStatus {
  if (status === 'approved') return 'approved';
  if (status === 'pending') return 'applied';
  return 'none';
}

export async function getZoneCaptainApplication(): Promise<{ status: ZoneCaptainStatus; ward?: string }> {
  try {
    const res = await api.get<{ success: boolean; application: ZoneCaptainApplication | null }>('/zone-captains/status');
    if (!res.application) return { status: 'none' };
    return { status: toUiStatus(res.application.status), ward: res.application.ward };
  } catch (err) {
    console.error('[ZoneCaptains] Failed to load application status:', err);
    return { status: 'none' };
  }
}

export async function submitZoneCaptainApplication(ward: string, coverageEstimate: number): Promise<ZoneCaptainSubmitResult> {
  try {
    const res = await api.post<{ success: boolean; application?: ZoneCaptainApplication; error?: string }>('/zone-captains', {
      ward,
      coverageEstimate
    });
    if (!res.success) {
      return { success: false, error: res.error || 'Could not submit your application.' };
    }
    return { success: true, application: res.application };
  } catch (err: any) {
    return { success: false, error: err.message || 'Could not submit your application.' };
  }
}
