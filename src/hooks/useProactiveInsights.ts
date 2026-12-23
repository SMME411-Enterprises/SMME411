// src/hooks/useProactiveInsights.ts
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase/client';
import { fetchBusinessProactiveInsights, ProactiveInsight } from '../lib/intelligence/insightsService';
import { computeCompletedMilestoneIds } from '../lib/ux/celebration-engine';

// The fallback EMP201/VAT201 due dates below used to be computed as
// "<day> <this month> <this year>" unconditionally -- run on the 20th of
// the month, that renders "07 December 2026" and marks it isUrgent even
// though it's already in the past. This finds the next real occurrence of
// a given day-of-month instead, so the date shown is never already past.
function nextOccurrenceOfDay(day: number, from: Date = new Date()): Date {
  const candidate = new Date(from.getFullYear(), from.getMonth(), day);
  if (candidate < from) {
    return new Date(from.getFullYear(), from.getMonth() + 1, day);
  }
  return candidate;
}

function formatSADate(d: Date): string {
  return d.toLocaleDateString('en-ZA', { day: '2-digit', month: 'long', year: 'numeric' });
}

export interface TaxDeadline {
  id: string;
  title: string;
  dueDate: string;
  description: string;
  isUrgent: boolean;
}

export interface ExpiringCertificate {
  id: string;
  name: string;
  expiryDate: string;
  status: 'valid' | 'expiring_soon' | 'expired';
  issuer: string;
}

export interface FundingAlert {
  id: string;
  title: string;
  amount: string;
  matchScore: number;
  provider: string;
  deadline?: string;
}

export function useProactiveInsights(businessId: string = 'default-biz') {
  const [insights, setInsights] = useState<ProactiveInsight[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [taxDeadlines, setTaxDeadlines] = useState<TaxDeadline[]>([]);
  const [expiringCertificates, setExpiringCertificates] = useState<ExpiringCertificate[]>([]);
  const [fundingAlerts, setFundingAlerts] = useState<FundingAlert[]>([]);
  // Real milestones this business has actually reached -- same real
  // signals and the same shared computeCompletedMilestoneIds() definition
  // HomePortal.tsx uses, never a fabricated/decorative list. A caller
  // that wants celebration popups passes this straight to
  // CelebrationEngine's completedMilestoneIds prop.
  const [completedMilestoneIds, setCompletedMilestoneIds] = useState<string[]>([]);

  const loadProactiveData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      // 1. Fetch main insights
      const fetchedInsights = await fetchBusinessProactiveInsights(businessId);
      setInsights(fetchedInsights);

      // 2. Fetch specific tax deadlines, certificates, and funding alerts from Supabase or derived insights
      try {
        const { data: taxData } = await supabase
          .from('tax_deadlines')
          .select('*')
          .eq('business_id', businessId);

        if (taxData && taxData.length > 0) {
          setTaxDeadlines(
            taxData.map((d: any) => ({
              id: d.id,
              title: d.title || 'Tax Return',
              dueDate: d.due_date,
              description: d.description,
              isUrgent: d.is_urgent ?? true
            }))
          );
        } else {
          // Fallback tax deadlines -- generic reminders, not this
          // business's real filing history (none exists in tax_deadlines
          // yet). Dates are the next real occurrence of each filing day,
          // never already past. VAT201's real cycle depends on the
          // vendor's Category A/B registration, which this app doesn't
          // track yet -- labeled as an estimate rather than asserting a
          // specific month as if it were this business's real cycle.
          const now = new Date();
          const emp201Due = nextOccurrenceOfDay(7, now);
          const vat201Due = nextOccurrenceOfDay(25, now);
          const daysUntilEmp201 = Math.ceil((emp201Due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
          setTaxDeadlines([
            {
              id: 'td-emp201',
              title: `SARS EMP201 (${emp201Due.toLocaleString('default', { month: 'long' })})`,
              dueDate: formatSADate(emp201Due),
              description: 'PAYE, UIF, and SDL monthly declaration due',
              isUrgent: daysUntilEmp201 <= 7
            },
            {
              id: 'td-vat201',
              title: `SARS VAT201 Bi-Monthly Return (Estimate)`,
              dueDate: formatSADate(vat201Due),
              description: 'Generic bi-monthly estimate -- your real VAT201 cycle depends on your Category A/B vendor registration, which this app doesn\'t track yet.',
              isUrgent: false
            }
          ]);
        }

        const { data: certData } = await supabase
          .from('compliance_certificates')
          .select('*')
          .eq('business_id', businessId);

        if (certData && certData.length > 0) {
          setExpiringCertificates(
            certData.map((c: any) => ({
              id: c.id,
              name: c.name,
              expiryDate: c.expiry_date,
              status: c.status || 'expiring_soon',
              issuer: c.issuer || 'CIPC/SARS'
            }))
          );
        } else {
          // Generic examples, not this business's real certificates (none
          // exist in compliance_certificates yet) -- expiryDate used to
          // hold vague non-dates ("Within 30 Days", "Valid for 12 Months")
          // in a field shaped like a real date, with no disclosure that
          // these weren't this business's real expiry dates.
          setExpiringCertificates([
            {
              id: 'cert-sars-pin',
              name: 'SARS Tax Compliance Status Pin (Example)',
              expiryDate: 'Not tracked for this business yet',
              status: 'expiring_soon',
              issuer: 'SARS eFiling'
            },
            {
              id: 'cert-bbbee',
              name: 'B-BBEE Sworn Affidavit (Example)',
              expiryDate: 'Not tracked for this business yet',
              status: 'valid',
              issuer: 'dtic Commissioner of Oaths'
            }
          ]);
        }

        const { data: fundData } = await supabase
          .from('funding_alerts')
          .select('*')
          .eq('business_id', businessId);

        if (fundData && fundData.length > 0) {
          setFundingAlerts(
            fundData.map((f: any) => ({
              id: f.id,
              title: f.title,
              amount: f.amount || 'R250,000',
              matchScore: f.match_score || 92,
              provider: f.provider || 'SEFA',
              deadline: f.deadline
            }))
          );
        } else {
          // Generic program listings, not personalized matches -- matchScore
          // used to be a specific-looking per-business number (98/95/88)
          // with nothing behind it actually comparing this business against
          // the program's real criteria, the same fabricated-personalization
          // pattern fixed in src/lib/intelligence/insightsService.ts. Set to
          // 0 here (no consuming UI currently renders this field as of this
          // fix -- grepped, no live caller -- but it shouldn't claim a real
          // match percentage if one gets added later) rather than inventing
          // a number this business was never actually scored against.
          setFundingAlerts([
            {
              id: 'fund-spaza-1',
              title: 'SEDA & SEFA Spaza Shop Support Fund (www.spazashopfund.co.za)',
              amount: 'R10,000 - R100,000 Grant & Stock Voucher',
              matchScore: 0,
              provider: 'DSBD / SEFA / SEDA Portal',
              deadline: 'Active National Window'
            },
            {
              id: 'fund-sefa-1',
              title: 'SEFA Township Micro-Finance Grant',
              amount: 'Up to R250,000',
              matchScore: 0,
              provider: 'SEFA Credit Portal',
              deadline: 'Open Application Window'
            },
            {
              id: 'fund-seda-1',
              title: 'SEDA Technology Equipment Subsidy',
              amount: '80% Equipment Grant',
              matchScore: 0,
              provider: 'SEDA Technology Programme'
            }
          ]);
        }
      } catch (subErr) {
        console.warn('Sub-query error in useProactiveInsights, using fallback standards:', subErr);
      }

      // 3. Real milestone detection -- reads this business's actual
      // businesses row and certificates, then runs the exact same checks
      // HomePortal.tsx uses (via the shared computeCompletedMilestoneIds).
      // No real supplier-contract data source exists yet anywhere in this
      // app (confirmed: HomePortal.tsx resets `contracts` to [] for every
      // real signed-in business too), so hasSupplierContract honestly
      // stays false here rather than guessing.
      try {
        const { data: business } = await supabase
          .from('businesses')
          .select('trust_score, cipc_active, sars_active, employee_count, created_at, onboarding_completed')
          .eq('id', businessId)
          .maybeSingle();

        if (business) {
          const today = new Date().toISOString().slice(0, 10);
          const { data: activeCert } = await supabase
            .from('certificates')
            .select('id')
            .eq('business_id', businessId)
            .eq('status', 'active')
            .gte('expiry_date', today)
            .limit(1)
            .maybeSingle();

          setCompletedMilestoneIds(
            computeCompletedMilestoneIds({
              onboardingComplete: !!business.onboarding_completed,
              trustScore: Number(business.trust_score) || 0,
              cipcActive: !!business.cipc_active,
              sarsActive: !!business.sars_active,
              hasActiveCertificate: !!activeCert,
              hasSupplierContract: false,
              employeeCount: Number(business.employee_count) || 0,
              establishedAt: business.created_at || null,
            })
          );
        } else {
          setCompletedMilestoneIds([]);
        }
      } catch (milestoneErr) {
        console.warn('Milestone detection query failed in useProactiveInsights:', milestoneErr);
        setCompletedMilestoneIds([]);
      }
    } catch (err: any) {
      console.error('Error loading proactive insights:', err);
      setError(err?.message || 'Failed to fetch insights');
    } finally {
      setIsLoading(false);
    }
  }, [businessId]);

  useEffect(() => {
    loadProactiveData();
  }, [loadProactiveData]);

  return {
    insights,
    taxDeadlines,
    expiringCertificates,
    fundingAlerts,
    completedMilestoneIds,
    isLoading,
    error,
    refreshInsights: loadProactiveData
  };
}
