// src/lib/funding/AlternativeCreditFile.ts
//
// Most township/spaza businesses on this platform are unbanked or
// thin-file -- a single trust_score number is the only signal
// FundingApplicationService.evaluateApplication() (ApplicationSnapshot.ts)
// has ever used to decide a loan. But real money-movement data already
// exists across four separate tables that nothing has ever aggregated
// together: ledger_entries (WhatsApp-logged sales/expenses),
// pos_transactions (PayFast-confirmed POS sales), kazang_daily_summary
// (real daily VAS throughput -- the gross amount, not the 5% commission
// financial_transactions mirrors), and financial_transactions itself
// (thin today, but the only bank-sourced signal if one ever appears).
// This builds one honest, multi-channel cash-flow profile from all four --
// real numbers only, with an explicit insufficientData flag rather than a
// confident-looking figure computed from near-zero history.
import { createServerSupabaseClient } from '../supabase/serverClient';

const supabase = createServerSupabaseClient();

const WINDOW_DAYS = 90;
const TREND_WINDOW_DAYS = 30;
const MIN_TRANSACTIONS_FOR_SIGNAL = 3;
const MIN_COVERAGE_DAYS_FOR_SIGNAL = 14;
const MIN_WEEKLY_BUCKETS_FOR_VOLATILITY = 4;

export type CreditFileChannel = 'whatsapp_ledger' | 'pos_payfast' | 'kazang' | 'bank';

export interface AlternativeCreditFile {
  totalRevenue90d: number;
  transactionCount90d: number;
  activeDaysCount90d: number;
  activeChannels: CreditFileChannel[];
  channelDiversityScore: number;
  // null, not 0, whenever there isn't enough real history to compute a
  // meaningful figure -- a fabricated 0% trend or 0 volatility would read
  // as "flat/stable", which is a claim about data that doesn't exist.
  revenueTrendPct: number | null;
  revenueVolatility: number | null;
  dataCoverageDays: number;
  insufficientData: boolean;
  generatedAt: string;
}

interface RevenueEvent {
  date: Date;
  amount: number;
  channel: CreditFileChannel;
}

function daysAgo(n: number): Date {
  return new Date(Date.now() - n * 24 * 60 * 60 * 1000);
}

function dayKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

async function collectEvents(businessId: string, windowStart: Date): Promise<{ events: RevenueEvent[]; counts: Record<CreditFileChannel, number> }> {
  const events: RevenueEvent[] = [];
  const counts: Record<CreditFileChannel, number> = { whatsapp_ledger: 0, pos_payfast: 0, kazang: 0, bank: 0 };

  try {
    const { data } = await supabase
      .from('ledger_entries')
      .select('amount, type, date')
      .eq('business_id', businessId)
      .gte('date', windowStart.toISOString());
    for (const row of data || []) {
      if (row.type === 'SALE' && Number(row.amount) > 0) {
        events.push({ date: new Date(row.date), amount: Number(row.amount), channel: 'whatsapp_ledger' });
        counts.whatsapp_ledger++;
      }
    }
  } catch (e) {
    console.warn('[AlternativeCreditFile] ledger_entries read failed:', (e as Error).message);
  }

  try {
    const { data } = await supabase
      .from('pos_transactions')
      .select('total, payment_status, created_at')
      .eq('business_id', businessId)
      .gte('created_at', windowStart.toISOString());
    for (const row of data || []) {
      if (row.payment_status === 'completed' && Number(row.total) > 0) {
        events.push({ date: new Date(row.created_at), amount: Number(row.total), channel: 'pos_payfast' });
        counts.pos_payfast++;
      }
    }
  } catch (e) {
    console.warn('[AlternativeCreditFile] pos_transactions read failed:', (e as Error).message);
  }

  try {
    const { data } = await supabase
      .from('kazang_daily_summary')
      .select('date, total_amount, total_transactions')
      .eq('business_id', businessId)
      .gte('date', dayKey(windowStart));
    for (const row of data || []) {
      // total_amount is the real gross throughput for the day (what the
      // merchant's customers actually paid), not the 5% commission that's
      // the only Kazang figure financial_transactions ever sees -- that
      // commission is SMME411's own cut, not a signal of the business's
      // cash flow.
      if (Number(row.total_amount) > 0) {
        events.push({ date: new Date(row.date), amount: Number(row.total_amount), channel: 'kazang' });
      }
      counts.kazang += Number(row.total_transactions) || 0;
    }
  } catch (e) {
    console.warn('[AlternativeCreditFile] kazang_daily_summary read failed:', (e as Error).message);
  }

  try {
    const { data } = await supabase
      .from('financial_transactions')
      .select('amount, transaction_type, transaction_date')
      .eq('business_id', businessId)
      .in('transaction_type', ['credit', 'deposit'])
      .gte('transaction_date', windowStart.toISOString());
    for (const row of data || []) {
      if (Number(row.amount) > 0) {
        events.push({ date: new Date(row.transaction_date), amount: Number(row.amount), channel: 'bank' });
        counts.bank++;
      }
    }
  } catch (e) {
    console.warn('[AlternativeCreditFile] financial_transactions read failed:', (e as Error).message);
  }

  return { events, counts };
}

// Coefficient of variation (stddev / mean) across weekly revenue buckets --
// a dimensionless volatility figure comparable across businesses of very
// different sizes. Only computed once there are enough non-empty weeks to
// mean something; a business with one good week and twelve empty ones
// isn't "low volatility", it's undersampled.
function weeklyVolatility(events: RevenueEvent[], windowStart: Date): number | null {
  const weekTotals = new Map<number, number>();
  for (const ev of events) {
    const weekIndex = Math.floor((ev.date.getTime() - windowStart.getTime()) / (7 * 24 * 60 * 60 * 1000));
    weekTotals.set(weekIndex, (weekTotals.get(weekIndex) || 0) + ev.amount);
  }
  const nonEmptyWeeks = [...weekTotals.values()].filter((v) => v > 0);
  if (nonEmptyWeeks.length < MIN_WEEKLY_BUCKETS_FOR_VOLATILITY) return null;

  const mean = nonEmptyWeeks.reduce((s, v) => s + v, 0) / nonEmptyWeeks.length;
  if (mean <= 0) return null;
  const variance = nonEmptyWeeks.reduce((s, v) => s + (v - mean) ** 2, 0) / nonEmptyWeeks.length;
  return Math.sqrt(variance) / mean;
}

function revenueTrend(events: RevenueEvent[]): number | null {
  const recentStart = daysAgo(TREND_WINDOW_DAYS);
  const priorStart = daysAgo(TREND_WINDOW_DAYS * 2);

  let recent = 0;
  let prior = 0;
  for (const ev of events) {
    if (ev.date >= recentStart) recent += ev.amount;
    else if (ev.date >= priorStart) prior += ev.amount;
  }
  // A real +N% figure needs a real, non-zero prior period to compare
  // against -- reporting "+infinity%" (or silently clamping it to some
  // arbitrary number) when the prior period was simply empty would
  // overstate a business that only recently started transacting.
  if (prior <= 0) return null;
  return ((recent - prior) / prior) * 100;
}

export async function buildAlternativeCreditFile(businessId: string): Promise<AlternativeCreditFile> {
  const windowStart = daysAgo(WINDOW_DAYS);
  const { events, counts } = await collectEvents(businessId, windowStart);

  const totalRevenue90d = events.reduce((s, e) => s + e.amount, 0);
  const transactionCount90d = counts.whatsapp_ledger + counts.pos_payfast + counts.kazang + counts.bank;

  const activeDaySet = new Set(events.map((e) => dayKey(e.date)));
  const activeDaysCount90d = activeDaySet.size;

  const activeChannels = (Object.keys(counts) as CreditFileChannel[]).filter((c) => counts[c] > 0);

  const earliest = events.reduce<Date | null>((min, e) => (!min || e.date < min ? e.date : min), null);
  const dataCoverageDays = earliest ? Math.min(WINDOW_DAYS, Math.ceil((Date.now() - earliest.getTime()) / (24 * 60 * 60 * 1000))) : 0;

  const insufficientData = transactionCount90d < MIN_TRANSACTIONS_FOR_SIGNAL || dataCoverageDays < MIN_COVERAGE_DAYS_FOR_SIGNAL;

  return {
    totalRevenue90d: Math.round(totalRevenue90d * 100) / 100,
    transactionCount90d,
    activeDaysCount90d,
    activeChannels,
    channelDiversityScore: activeChannels.length,
    revenueTrendPct: insufficientData ? null : revenueTrend(events),
    revenueVolatility: insufficientData ? null : weeklyVolatility(events, windowStart),
    dataCoverageDays,
    insufficientData,
    generatedAt: new Date().toISOString()
  };
}

// A one-line WhatsApp/funder-facing summary -- never claims a trend or
// volatility figure the file itself reports as null.
export function summarizeCreditFile(file: AlternativeCreditFile): string {
  if (file.insufficientData) {
    return `Not enough transaction history yet (${file.transactionCount90d} transaction(s) over ${file.dataCoverageDays} day(s)) to build a real cash-flow profile.`;
  }
  const parts = [`R${file.totalRevenue90d.toLocaleString('en-ZA')} across ${file.channelDiversityScore} channel(s) over the last 90 days`];
  if (file.revenueTrendPct !== null) {
    const sign = file.revenueTrendPct >= 0 ? '+' : '';
    parts.push(`${sign}${file.revenueTrendPct.toFixed(0)}% vs. the prior 30 days`);
  }
  return parts.join(', ');
}
