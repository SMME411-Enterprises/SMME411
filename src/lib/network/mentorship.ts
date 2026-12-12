// src/lib/network/mentorship.ts
//
// This used to return the same 2 hardcoded mentors (John Khumalo, Mary
// Nkosi) for every business, and requestMentorship() always returned
// success with a fabricated "you will receive a WhatsApp invitation
// shortly" message -- no request was ever recorded anywhere and no
// WhatsApp message was ever sent. Now a thin client over the real
// backend/routes/mentorship.js endpoints (real mentors table, real
// mentorship_requests table, a real best-effort WhatsApp send).

import { api } from '../api/APIClient';

export interface Mentor {
  id: string;
  businessId: string;
  name: string;
  industry: string;
  trustScore: number;
  bio: string;
  specialties: string;
  availability: string;
}

export interface MentorshipRequestResult {
  success: boolean;
  requestId?: string;
  whatsappNotified: boolean;
  error?: string;
}

export interface IncomingMentorshipRequest {
  id: string;
  requesterBusinessName: string;
  requesterIndustry: string | null;
  goal: string;
  status: 'pending' | 'accepted' | 'declined' | 'completed';
  whatsappNotified: boolean;
  createdAt: string;
}

export class MentorshipNetwork {
  async findMentors(): Promise<Mentor[]> {
    try {
      const res = await api.get<{ mentors: Mentor[] }>('/mentorship/mentors');
      return res.mentors || [];
    } catch (err) {
      console.error('[Mentorship] Failed to load mentors:', err);
      return [];
    }
  }

  async getOwnMentorProfile(): Promise<Mentor | null> {
    try {
      const res = await api.get<{ mentor: Mentor | null }>('/mentorship/mentors/me');
      return res.mentor || null;
    } catch (err) {
      console.error('[Mentorship] Failed to load own mentor profile:', err);
      return null;
    }
  }

  async becomeMentor(profile: { bio?: string; specialties?: string; availability?: string }): Promise<Mentor> {
    const res = await api.post<{ success: boolean; mentor?: Mentor; error?: string }>('/mentorship/mentors', profile);
    if (!res.success || !res.mentor) {
      throw new Error(res.error || 'Could not save your mentor profile');
    }
    return res.mentor;
  }

  async setMentorActive(isActive: boolean): Promise<void> {
    const res = await api.put<{ success: boolean; error?: string }>('/mentorship/mentors/me', { isActive });
    if (!res.success) {
      throw new Error(res.error || 'Could not update your mentor status');
    }
  }

  async requestMentorship(mentorId: string, goal: string): Promise<MentorshipRequestResult> {
    try {
      const res = await api.post<{ success: boolean; request?: { id: string }; whatsappNotified?: boolean; error?: string }>(
        '/mentorship/request',
        { mentorId, goal }
      );
      if (!res.success) {
        return { success: false, whatsappNotified: false, error: res.error || 'Request failed' };
      }
      return { success: true, requestId: res.request?.id, whatsappNotified: !!res.whatsappNotified };
    } catch (err: any) {
      return { success: false, whatsappNotified: false, error: err.message || 'Request failed' };
    }
  }

  async getIncomingRequests(): Promise<IncomingMentorshipRequest[]> {
    try {
      const res = await api.get<{ requests: IncomingMentorshipRequest[] }>('/mentorship/requests/incoming');
      return res.requests || [];
    } catch (err) {
      console.error('[Mentorship] Failed to load incoming requests:', err);
      return [];
    }
  }

  async respondToRequest(requestId: string, status: 'accepted' | 'declined' | 'completed'): Promise<void> {
    const res = await api.put<{ success: boolean; error?: string }>(`/mentorship/requests/${requestId}`, { status });
    if (!res.success) {
      throw new Error(res.error || 'Could not update this request');
    }
  }
}

export const mentorshipNetwork = new MentorshipNetwork();
