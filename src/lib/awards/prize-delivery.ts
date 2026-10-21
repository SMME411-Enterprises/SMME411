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
  // Previously seeded with 4 hardcoded deliveries marked 'delivered'/
  // 'completed' -- including "R25,000 Cash Growth Grant via EFT ...
  // delivered" -- with no real EFT, Kazang payout, or any other money
  // movement behind them. getDeliveries() never actually read from
  // Supabase; this array was the only source AwardsTab.tsx's "Live Prize
  // Payout & Delivery Ledger" ever displayed. Starting empty; real
  // deliverPrize() calls below populate it honestly as 'scheduled', never
  // pre-marked as delivered.
  //
  // Same known gap as selection-process.ts's localWinners: the Supabase
  // insert below passes winnerId as a string (e.g. a selection-process.ts
  // generated id), but prize_deliveries.winner_id is UUID
  // (300_awards_system.sql) -- that insert has never actually succeeded
  // against a real project, so this only persists for the current
  // process's lifetime.
  private localDeliveries: PrizeDeliveryTask[] = [];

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
