// src/hooks/useProactiveInsights.ts
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase/client';
import { fetchBusinessProactiveInsights, ProactiveInsight } from '../lib/intelligence/insightsService';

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
          // Fallback tax deadlines
          const now = new Date();
          const currentMonth = now.toLocaleString('default', { month: 'long' });
          const year = now.getFullYear();
          setTaxDeadlines([
            {
              id: 'td-emp201',
              title: `SARS EMP201 (${currentMonth})`,
              dueDate: `07 ${currentMonth} ${year}`,
              description: 'PAYE, UIF, and SDL monthly declaration due',
              isUrgent: true
            },
            {
              id: 'td-vat201',
              title: `SARS VAT201 Bi-Monthly Return`,
              dueDate: `25 ${currentMonth} ${year}`,
              description: 'Value Added Tax declaration for active vendors',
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
          setExpiringCertificates([
            {
              id: 'cert-sars-pin',
              name: 'SARS Tax Compliance Status Pin',
              expiryDate: 'Within 30 Days',
              status: 'expiring_soon',
              issuer: 'SARS eFiling'
            },
            {
              id: 'cert-bbbee',
              name: 'B-BBEE Sworn Affidavit',
              expiryDate: 'Valid for 12 Months',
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
    isLoading,
    error,
    refreshInsights: loadProactiveData
  };
}
