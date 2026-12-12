// tests/unit/intelligence/marketplace-insights-card.test.tsx
//
// MarketplaceInsightsCard.tsx is the real UI entry point for Marketplace
// Intelligence: it must offer this business's own real sales categories
// (from GET /intelligence/marketplace/categories, backed by
// fact_sales_transactions -- not a hardcoded list) and call the real
// per-category analyze route with this business's own id.
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

const mockGet = jest.fn();
const mockPost = jest.fn();
jest.mock('../../../src/lib/api/APIClient', () => ({
  api: {
    get: (...args: any[]) => mockGet(...args),
    post: (...args: any[]) => mockPost(...args)
  }
}));

import { MarketplaceInsightsCard } from '../../../src/components/intelligence/MarketplaceInsightsCard';

describe('MarketplaceInsightsCard (src/components/intelligence/MarketplaceInsightsCard.tsx)', () => {
  beforeEach(() => {
    mockGet.mockReset();
    mockPost.mockReset();
  });

  test('loads and renders this business\'s own real sales categories, not a hardcoded list', async () => {
    mockGet.mockImplementation((endpoint: string) => {
      if (endpoint === '/onboarding/business') {
        return Promise.resolve({ success: true, business: { id: 'b-real-business' } });
      }
      if (endpoint === '/intelligence/marketplace/categories') {
        return Promise.resolve({ success: true, categories: ['Groceries', 'Airtime'] });
      }
      return Promise.reject(new Error(`unexpected endpoint ${endpoint}`));
    });

    render(<MarketplaceInsightsCard />);

    await waitFor(() => expect(screen.getByText('Groceries')).toBeInTheDocument());
    expect(screen.getByText('Airtime')).toBeInTheDocument();
    expect(mockGet).toHaveBeenCalledWith('/intelligence/marketplace/categories');
  });

  test('shows an honest empty state when this business has no real sales categories yet', async () => {
    mockGet.mockImplementation((endpoint: string) => {
      if (endpoint === '/onboarding/business') {
        return Promise.resolve({ success: true, business: { id: 'b-real-business' } });
      }
      if (endpoint === '/intelligence/marketplace/categories') {
        return Promise.resolve({ success: true, categories: [] });
      }
      return Promise.reject(new Error(`unexpected endpoint ${endpoint}`));
    });

    render(<MarketplaceInsightsCard />);

    await waitFor(() => expect(screen.getByText(/No sales categories found yet/i)).toBeInTheDocument());
  });

  test('analyzing a selected category calls the real per-business analyze route and renders the real response', async () => {
    mockGet.mockImplementation((endpoint: string) => {
      if (endpoint === '/onboarding/business') {
        return Promise.resolve({ success: true, business: { id: 'b-real-business' } });
      }
      if (endpoint === '/intelligence/marketplace/categories') {
        return Promise.resolve({ success: true, categories: ['Groceries'] });
      }
      return Promise.reject(new Error(`unexpected endpoint ${endpoint}`));
    });
    mockPost.mockResolvedValue({
      success: true,
      patterns: {
        category: 'Groceries',
        avgDaily: 120,
        daily: { peakHour: 14, description: 'Highest sales volume around 14:00 based on 10 real sales' },
        weekly: { peakDay: 'Saturday', description: 'Saturday is the highest-volume day based on 10 real sales' },
        monthly: { peakWeek: 2, description: 'Week 2 of the month sees the highest volume based on 10 real sales' },
        seasonal: { peakSeason: null, description: 'Sales history only spans one month so far -- too little to identify a seasonal pattern' }
      },
      predictions: { nextWeekVolume: 840, nextMonthVolume: 3600, confidence: 0.5, trend: 0.1 },
      recommendations: [],
      supplierMatch: { available: false, reason: 'Supplier matching needs a real supplier/pricing catalog, which does not exist in this app yet -- the current supplier list is a fixed demo set, not real data.' }
    });

    render(<MarketplaceInsightsCard />);

    await waitFor(() => expect(screen.getByText('Groceries')).toBeInTheDocument());
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Groceries' } });
    fireEvent.click(screen.getByText('Analyze Category'));

    await waitFor(() => expect(mockPost).toHaveBeenCalledWith(
      '/intelligence/marketplace/b-real-business/categories/Groceries/analyze',
      {}
    ));

    await waitFor(() => expect(screen.getByTestId('marketplace-analysis-result')).toBeInTheDocument());
    expect(screen.getByText(/R 840/)).toBeInTheDocument();
    expect(screen.getByText('Supplier Matching Not Yet Available')).toBeInTheDocument();
    expect(screen.getByText(/Supplier matching needs a real supplier\/pricing catalog/)).toBeInTheDocument();
  });
});
