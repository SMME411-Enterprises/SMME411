// src/lib/network/stokvels.ts
//
// StokvelsTab used to seed 3 hardcoded buying pools with invented member
// counts and "estimated savings" figures, and joining/creating a pool only
// ever touched local component state -- nothing was ever persisted, so
// every visitor saw the same 3 pools. Now a thin client over the real
// backend/routes/stokvels.js endpoints (real stokvel_pools table, real
// stokvel_pool_members table).

import { api } from '../api/APIClient';

export interface StokvelPool {
  id: string;
  name: string;
  category: string;
  region: string;
  minOrder: string | null;
  nextOrderDate: string | null;
  savingsEstimate: string | null;
  leadCaptain: string;
  captainBusinessId: string;
  membersCount: number;
}

export interface NewStokvelPoolInput {
  name: string;
  category: string;
  region: string;
  minOrder?: string;
  nextOrderDate?: string;
  savingsEstimate?: string;
}

export class StokvelNetwork {
  async listPools(): Promise<StokvelPool[]> {
    try {
      const res = await api.get<{ pools: StokvelPool[] }>('/stokvels/pools');
      return res.pools || [];
    } catch (err) {
      console.error('[Stokvels] Failed to load pools:', err);
      return [];
    }
  }

  async getOwnMemberships(): Promise<string[]> {
    try {
      const res = await api.get<{ poolIds: string[] }>('/stokvels/pools/mine');
      return res.poolIds || [];
    } catch (err) {
      console.error('[Stokvels] Failed to load own memberships:', err);
      return [];
    }
  }

  async createPool(input: NewStokvelPoolInput): Promise<StokvelPool> {
    const res = await api.post<{ success: boolean; pool?: StokvelPool; error?: string }>('/stokvels/pools', input);
    if (!res.success || !res.pool) {
      throw new Error(res.error || 'Could not create this buying pool');
    }
    return res.pool;
  }

  async joinPool(poolId: string): Promise<void> {
    const res = await api.post<{ success: boolean; error?: string }>(`/stokvels/pools/${poolId}/join`, {});
    if (!res.success) {
      throw new Error(res.error || 'Could not join this pool');
    }
  }

  async leavePool(poolId: string): Promise<void> {
    const res = await api.post<{ success: boolean; error?: string }>(`/stokvels/pools/${poolId}/leave`, {});
    if (!res.success) {
      throw new Error(res.error || 'Could not leave this pool');
    }
  }
}

export const stokvelNetwork = new StokvelNetwork();
