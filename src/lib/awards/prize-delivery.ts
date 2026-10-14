import { PRIZE_STRUCTURE } from './prizes';
import { supabase } from '../db/supabase';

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

export class PrizeDeliverySystem {
  private localDeliveries: PrizeDeliveryTask[] = [
    {
      id: 'del-01',
      winnerId: 'win-01',
      type: 'cash',
      amount: 25000,
      description: 'R25,000 Cash Growth Grant via EFT to verified business bank account',
      status: 'delivered',
      scheduledDate: '2026-04-05',
      deliveredAt: '2026-04-07',
      createdAt: '2026-03-31',
    },
    {
      id: 'del-02',
      winnerId: 'win-01',
      type: 'membership',
      description: '365 Days Free SMME411 Premium Operating License Tier',
      status: 'completed',
      scheduledDate: '2026-04-01',
      deliveredAt: '2026-04-01',
      createdAt: '2026-03-31',
    },
    {
      id: 'del-03',
      winnerId: 'win-02',
      type: 'cash',
      amount: 15000,
      description: 'R15,000 Cash Micro-Grant via Kazang Merchant Wallet',
      status: 'delivered',
      scheduledDate: '2026-04-05',
      deliveredAt: '2026-04-06',
      createdAt: '2026-03-31',
    },
    {
      id: 'del-04',
      winnerId: 'win-03',
      type: 'marketing',
      description: 'National Corporate Procurement Spotlight & Media Press Release',
      status: 'processing',
      scheduledDate: '2026-07-15',
      createdAt: '2026-06-30',
    }
  ];

  async deliverPrize(winnerId: string, categoryId: string, position: 'winner' | 'runner_up' = 'winner'): Promise<PrizeDeliveryTask[]> {
    const categoryPrizes = (PRIZE_STRUCTURE as any)[categoryId];
    const prizeConfig = categoryPrizes ? categoryPrizes[position === 'winner' ? 'winner' : 'runnersUp'] : null;

    if (!prizeConfig) {
      console.warn(`No prize structure found for category ${categoryId}`);
      return [];
    }

    const createdTasks: PrizeDeliveryTask[] = [];

    // Schedule Cash
    if (prizeConfig.cash) {
      const cashTask: PrizeDeliveryTask = {
        id: `del-cash-${Date.now()}`,
        winnerId,
        type: 'cash',
        amount: prizeConfig.cash,
        description: `R${prizeConfig.cash.toLocaleString()} Growth Grant via verified business payout`,
        status: 'scheduled',
        scheduledDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        createdAt: new Date().toISOString(),
      };
      createdTasks.push(cashTask);
      this.localDeliveries.unshift(cashTask);
    }

    // Schedule Membership
    if (prizeConfig.membership) {
      const memTask: PrizeDeliveryTask = {
        id: `del-mem-${Date.now()}`,
        winnerId,
        type: 'membership',
        description: `${prizeConfig.duration || 365} days of ${prizeConfig.membership.toUpperCase()} SMME411 Access`,
        status: 'completed',
        scheduledDate: new Date().toISOString().split('T')[0],
        deliveredAt: new Date().toISOString().split('T')[0],
        createdAt: new Date().toISOString(),
      };
      createdTasks.push(memTask);
      this.localDeliveries.unshift(memTask);
    }

    // Schedule Coaching
    if (prizeConfig.coaching) {
      const coachTask: PrizeDeliveryTask = {
        id: `del-coach-${Date.now()}`,
        winnerId,
        type: 'coaching',
        description: `${prizeConfig.coaching} Monthly 1-on-1 Executive ESD Coaching Sessions`,
        status: 'scheduled',
        scheduledDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        createdAt: new Date().toISOString(),
      };
      createdTasks.push(coachTask);
      this.localDeliveries.unshift(coachTask);
    }

    // Schedule Marketing / PR
    if (prizeConfig.marketingPackage || prizeConfig.prPackage) {
      const prTask: PrizeDeliveryTask = {
        id: `del-pr-${Date.now()}`,
        winnerId,
        type: 'pr',
        description: 'Comprehensive National PR, Radio Feature, and Enterprise Procurement Package',
        status: 'scheduled',
        scheduledDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        createdAt: new Date().toISOString(),
      };
      createdTasks.push(prTask);
      this.localDeliveries.unshift(prTask);
    }

    try {
      if (supabase) {
        for (const task of createdTasks) {
          await supabase.from('prize_deliveries').insert({
            winner_id: task.winnerId,
            type: task.type,
            amount: task.amount,
            description: task.description,
            status: task.status,
            scheduled_date: task.scheduledDate,
            delivered_at: task.deliveredAt,
          });
        }
      }
    } catch (err) {
      console.warn('Supabase prize_deliveries insert fallback:', err);
    }

    return createdTasks;
  }

  async getDeliveries(winnerId?: string): Promise<PrizeDeliveryTask[]> {
    if (winnerId) {
      return this.localDeliveries.filter((d) => d.winnerId === winnerId);
    }
    return this.localDeliveries;
  }
}

export const prizeDeliverySystem = new PrizeDeliverySystem();
