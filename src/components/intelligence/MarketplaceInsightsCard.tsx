// src/components/intelligence/MarketplaceInsightsCard.tsx
//
// Real entry point for Marketplace Intelligence: lets the trader pick one
// of their own real sales categories (from fact_sales_transactions, via
// GET /intelligence/marketplace/categories) and run the real analysis
// route (POST /intelligence/marketplace/:businessId/categories/:category/analyze),
// rendering only what that route actually returns. No fabricated
// placeholder patterns/predictions -- every state below (loading, no
// categories yet, no patterns yet) is an honest reflection of what real
// data exists for this business.
import React, { useEffect, useState } from 'react';
import { ShoppingBag, TrendingUp, AlertCircle, Loader2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Button } from '@/components/ui/Button';
import { api } from '../../lib/api/APIClient';

interface AnalysisResult {
  patterns: {
    category: string;
    avgDaily: number;
    daily: { peakHour: number | null; description: string };
    weekly: { peakDay: string | null; description: string };
    monthly: { peakWeek: number | null; description: string };
    seasonal: { peakSeason: string | null; description: string };
  };
  predictions: {
    nextWeekVolume: number;
    nextMonthVolume: number;
    confidence: number;
    trend: number;
  };
  recommendations: Array<{ type: string; title: string; description: string; action: string; priority: string }>;
  supplierMatch: { available: boolean; reason: string };
}

export function MarketplaceInsightsCard() {
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const ownBusiness = await api.get<{ success: boolean; business: any }>('/onboarding/business');
        const id = ownBusiness?.business?.id || null;
        if (cancelled) return;
        setBusinessId(id);

        const categoriesRes = await api.get<{ success: boolean; categories: string[] }>('/intelligence/marketplace/categories');
        if (cancelled) return;
        setCategories(categoriesRes?.categories || []);
      } catch (e) {
        if (!cancelled) setError('Could not load your real sales categories.');
      } finally {
        if (!cancelled) setLoadingCategories(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const handleAnalyze = async () => {
    if (!businessId || !selectedCategory) return;
    setAnalyzing(true);
    setError(null);
    setResult(null);
    try {
      const res = await api.post<AnalysisResult & { success: boolean }>(
        `/intelligence/marketplace/${businessId}/categories/${encodeURIComponent(selectedCategory)}/analyze`,
        {}
      );
      setResult(res);
    } catch (e) {
      setError('Could not analyze this category right now.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <Card className="p-6 bg-slate-900 border border-slate-800">
      <h3 className="text-base font-bold text-slate-100 mb-1 tracking-tight flex items-center">
        <ShoppingBag className="w-4.5 h-4.5 text-indigo-400 mr-2" />
        Marketplace Intelligence
      </h3>
      <p className="text-xs text-slate-500 mb-5">
        Real sales patterns for a category your business has actually sold.
      </p>

      {loadingCategories && (
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Loader2 className="w-4 h-4 animate-spin" />
          Loading your real sales categories...
        </div>
      )}

      {!loadingCategories && categories.length === 0 && (
        <div className="text-xs text-slate-400 bg-slate-950/60 border border-slate-800/60 rounded-xl p-4">
          No sales categories found yet -- record some sales to unlock marketplace intelligence for this business.
        </div>
      )}

      {!loadingCategories && categories.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 mb-5">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 font-mono"
          >
            <option value="">Select a category...</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
          <Button
            size="sm"
            disabled={!selectedCategory || analyzing || !businessId}
            onClick={handleAnalyze}
            className="font-mono text-xxs font-bold"
          >
            {analyzing ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <TrendingUp className="w-3.5 h-3.5 mr-1.5" />}
            Analyze Category
          </Button>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 text-xs text-rose-400 bg-rose-500/5 border border-rose-500/10 rounded-xl p-3 mb-4">
          <AlertCircle className="w-4 h-4" />
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-4" data-testid="marketplace-analysis-result">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-slate-950/60 border border-slate-800/60 rounded-xl p-3.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Predicted Next Week</span>
              <p className="text-lg font-black text-slate-100 font-mono">R {result.predictions.nextWeekVolume.toLocaleString()}</p>
            </div>
            <div className="bg-slate-950/60 border border-slate-800/60 rounded-xl p-3.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Prediction Confidence</span>
              <p className="text-lg font-black text-slate-100 font-mono">{Math.round(result.predictions.confidence * 100)}%</p>
            </div>
          </div>

          <div className="space-y-2 text-xs text-slate-300">
            <p>{result.patterns.daily.description}</p>
            <p>{result.patterns.weekly.description}</p>
            <p>{result.patterns.monthly.description}</p>
            <p>{result.patterns.seasonal.description}</p>
          </div>

          {result.recommendations.map((rec, i) => (
            <div key={i} className="bg-indigo-500/5 border border-indigo-500/10 rounded-xl p-3.5 text-xs text-slate-200">
              <p className="font-bold">{rec.title}</p>
              <p className="text-slate-400 mt-1">{rec.description}</p>
              <p className="text-slate-500 mt-1">{rec.action}</p>
            </div>
          ))}

          <StatusBadge
            label={result.supplierMatch.available ? 'Supplier Matching Available' : 'Supplier Matching Not Yet Available'}
            tone={result.supplierMatch.available ? 'success' : 'neutral'}
            size="sm"
          />
          {!result.supplierMatch.available && (
            <p className="text-[11px] text-slate-500">{result.supplierMatch.reason}</p>
          )}
        </div>
      )}
    </Card>
  );
}
