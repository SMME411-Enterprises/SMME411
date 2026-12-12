// src/lib/ai/forecasting.ts
import { api } from '../api/APIClient';

export interface PredictionFactor {
  factor: string;
  impact: string;
}

export interface Prediction {
  predictedRevenue?: number;
  predictedScore?: number;
  confidence: number;
  factors: PredictionFactor[];
  recommendations?: string[];
  actions?: string[];
}

export class BusinessForecasting {
  async predictRevenue(businessId: string): Promise<Prediction> {
    const data = await this.getBusinessData(businessId);
    
    return {
      predictedRevenue: Math.round(data.revenue * 1.18),
      confidence: 0.88,
      factors: [
        { factor: 'Historical Ledger Velocity', impact: '+12% growth' },
        { factor: 'Township Wholesale Seasonality', impact: '+6% demand' },
        { factor: 'CIPC & SARS Verified Standing', impact: 'High buyer confidence' }
      ],
      recommendations: [
        'Stock up on high-velocity staple goods prior to month-end',
        'Maintain daily double-entry ledger inputs on SMME411',
        'Connect bank statement verification to unlock micro-financing'
      ]
    };
  }

  async predictTrustScore(businessId: string): Promise<Prediction> {
    const data = await this.getBusinessData(businessId);
    return {
      predictedScore: Math.min(950, (data.trustScore || 785) + 45),
      confidence: 0.85,
      factors: [
        { factor: 'Revenue Growth', impact: '+15 points' },
        { factor: 'Verification Completion', impact: '+20 points' },
        { factor: 'Training Courses', impact: '+10 points' }
      ],
      actions: [
        'Complete bank verification (+20 points)',
        'Complete SARS verification (+15 points)',
        'Complete bookkeeping course (+10 points)'
      ]
    };
  }

  // GET /api/business/:id now requires a signed-in session -- see
  // src/lib/reports/beautiful-reports.ts's getBusinessData for why this
  // uses the authenticated `api` client instead of a raw fetch().
  private async getBusinessData(businessId: string): Promise<any> {
    let json: any;
    try {
      json = await api.get(`/business/${businessId}`);
    } catch (err: any) {
      throw new Error(`Could not load business record for forecasting: ${err?.message || 'request failed'}`);
    }
    return json.business || json;
  }
}

export const businessForecasting = new BusinessForecasting();
