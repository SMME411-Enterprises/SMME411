import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ApplicationReviewPanel } from '../../../src/components/funding/funder-hub/ApplicationReviewPanel';
import { api, APIError } from '../../../src/lib/api/APIClient';

jest.mock('../../../src/lib/api/APIClient', () => {
  const actual = jest.requireActual('../../../src/lib/api/APIClient');
  return { ...actual, api: { get: jest.fn() } };
});

const reviewApplication: any = {
  id: 'app-1',
  businessId: 'biz-1',
  businessName: 'Mama Thandi Spaza',
  funderId: 'funder-1',
  amount: 5000,
  termMonths: 6,
  interestRate: 12,
  status: 'pending',
  businessSnapshot: { trustScore: 700, monthlyRevenue: 10000, businessAge: 2, complianceScore: 80, registrationStatus: 'registered' },
  createdAt: new Date().toISOString()
};

const reviewDecision = { approved: true, approvedAmount: 5000, approvedRate: 12, approvedTerm: 6, rejectionReason: '' };

function renderPanel() {
  return render(
    <ApplicationReviewPanel
      reviewApplication={reviewApplication}
      reviewDecision={reviewDecision}
      setReviewDecision={() => {}}
      currentTrustScore={700}
      isProductionEnv={false}
      onClose={() => {}}
      onSubmit={() => {}}
      onToggleAcademyCompletion={() => {}}
    />
  );
}

describe('ApplicationReviewPanel external research', () => {
  afterEach(() => jest.clearAllMocks());

  it('shows real search results returned by the backend', async () => {
    (api.get as jest.Mock).mockResolvedValue({
      success: true,
      businessName: 'Mama Thandi Spaza',
      query: '"Mama Thandi Spaza" Soweto South Africa',
      costDollars: 0.005,
      results: [{ title: 'Mama Thandi Spaza profile', url: 'https://example.com/biz', publishedDate: '2026-01-01', author: null, highlight: 'A thriving local spaza.' }]
    });

    renderPanel();
    fireEvent.click(screen.getByText(/search the web/i));

    await waitFor(() => expect(screen.getByText('Mama Thandi Spaza profile')).toBeInTheDocument());
    expect(api.get).toHaveBeenCalledWith('/funders/business-research/biz-1');
    expect(screen.getByText(/A thriving local spaza/)).toBeInTheDocument();
  });

  it('shows an honest "not configured" message instead of fabricating results on a 503', async () => {
    (api.get as jest.Mock).mockRejectedValue(new APIError(503, JSON.stringify({ success: false, error: 'not configured' })));

    renderPanel();
    fireEvent.click(screen.getByText(/search the web/i));

    await waitFor(() => expect(screen.getByText(/isn't configured on this server/i)).toBeInTheDocument());
  });

  it('shows a real error message rather than silently failing', async () => {
    (api.get as jest.Mock).mockRejectedValue(new APIError(500, JSON.stringify({ success: false, error: 'Exa request failed' })));

    renderPanel();
    fireEvent.click(screen.getByText(/search the web/i));

    await waitFor(() => expect(screen.getByText('Exa request failed')).toBeInTheDocument());
  });
});
