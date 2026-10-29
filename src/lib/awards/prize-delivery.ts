import { api } from '../api/APIClient';

export interface PrizeDeliveryTask {
  id: string;
  winnerId: string;
  type: 'cash' | 'membership' | 'coaching' | 'marketing' | 'pr' | 'other';
  amount?: number;
  description: string;
  status: 'scheduled' | 'processing' | 'delivered' | 'completed';
  scheduledDate: string;
  deliveredAt?: string;
  createdAt: string;
}

// Previously this entire class ran client-side against the anon/
// authenticated Supabase key and could never actually write a delivery
// row (same category_id/RLS issues as selection-process.ts), and let any
// visitor trigger a "Schedule Sample Payout" button whose success toast
// claimed a real EFT had been dispatched. Real prize scheduling now runs
// server-side, admin-gated (backend/routes/awards.js) -- this class is
// now a thin client for that real endpoint.
export class PrizeDeliverySystem {
  async deliverPrize(winnerId: string, _categoryId?: string, _position?: 'winner' | 'runner_up'): Promise<PrizeDeliveryTask[]> {
    const data: any = await api.post(`/awards/winners/${winnerId}/deliver-prize`, {});
    return data.deliveries || [];
  }

  async getDeliveries(winnerId?: string): Promise<PrizeDeliveryTask[]> {
    const query = winnerId ? `?winnerId=${encodeURIComponent(winnerId)}` : '';
    const data: any = await api.request(`/awards/deliveries${query}`, { method: 'GET' });
    return data.deliveries || [];
  }
}

export const prizeDeliverySystem = new PrizeDeliverySystem();
