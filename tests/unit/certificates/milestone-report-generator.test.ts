const mockFrom = jest.fn();

jest.mock('../../../src/lib/db/supabase', () => ({
  supabase: { from: (...args: any[]) => mockFrom(...args) },
}));

import { capturedPdfInstances } from './pdfSpyHelper';
import { MilestoneReportGenerator } from '../../../src/lib/reports/MilestoneReportGenerator';

// Builds a chainable query-builder stub whose terminal methods resolve to
// the given result, matching the subset of the supabase client this
// generator actually calls (.select/.eq/.order/.limit/.single).
function chain(result: { data: any; error?: any }) {
  const builder: any = {
    select: jest.fn(() => builder),
    eq: jest.fn(() => builder),
    order: jest.fn(() => builder),
    limit: jest.fn(() => builder),
    single: jest.fn(() => Promise.resolve(result)),
    then: (resolve: any) => Promise.resolve(result).then(resolve),
  };
  return builder;
}

describe('MilestoneReportGenerator', () => {
  let generator: MilestoneReportGenerator;

  beforeEach(() => {
    generator = new MilestoneReportGenerator();
    mockFrom.mockReset();
    capturedPdfInstances.length = 0;
  });

  const instance = () => capturedPdfInstances[capturedPdfInstances.length - 1];
  const textCalls = () => instance().text.mock.calls.map((call: any[]) => String(call[0]));
  const addImageCalls = () => instance().addImage.mock.calls;
  const saveCalls = () => instance().save.mock.calls;

  describe('fetchMilestoneReportData', () => {
    it('flags data as unavailable and returns an honest placeholder when the business cannot be loaded', async () => {
      mockFrom.mockImplementation(() => chain({ data: null, error: { message: 'not found' } }));

      const result = await generator.fetchMilestoneReportData('missing-biz');

      expect(result.dataSource).toBe('unavailable');
      expect(result.businessName).toBe('My Business');
    });

    it('marks cipcVerified/sarsVerified from the real business flags when the business loads successfully', async () => {
      mockFrom.mockImplementation((table: string) => {
        if (table === 'businesses') {
          return chain({
            data: {
              id: 'biz-3',
              name: 'Langa Hardware',
              created_at: '2025-01-01T00:00:00Z',
              cipc_active: true,
              sars_active: false,
              overall_score: 500,
            },
          });
        }
        return chain({ data: null });
      });

      const result = await generator.fetchMilestoneReportData('biz-3');

      expect(result.dataSource).toBe('live');
      expect(result.cipcVerified).toBe(true);
      expect(result.sarsVerified).toBe(false);
    });
  });

  describe('generateReportPDF', () => {
    const baseData = {
      businessId: 'biz-4',
      businessName: 'Mitchell’s Plain Traders',
      certificateNumber: 'SMME411-0001',
      level: 'verified',
      trustScore: 480,
      location: 'Cape Town, ZA',
      issueDate: '2025-06-01T00:00:00Z',
      expiryDate: '2026-06-01T00:00:00Z',
      verificationHash: 'hash-abc123',
    };

    it('prints an honest unavailable-data notice instead of claiming an active verified grid state when dataSource is unavailable', async () => {
      await generator.generateReportPDF({ ...baseData, dataSource: 'unavailable' });

      const printed = textCalls().join(' | ');
      expect(printed).toContain('DATA STATUS: UNAVAILABLE');
      expect(printed).not.toContain('VERIFIED GRID STATE: ACTIVE');
    });

    it('claims an active verified grid state when real data was loaded', async () => {
      await generator.generateReportPDF({ ...baseData, dataSource: 'live' });

      expect(textCalls().join(' | ')).toContain('VERIFIED GRID STATE: ACTIVE');
    });

    it('does not print the fake personal signature / "VERIFIED ON-GRID" footer', async () => {
      await generator.generateReportPDF({ ...baseData, dataSource: 'live' });

      const printed = textCalls().join(' | ');
      expect(printed).not.toContain('Thokozani Nkwanyana');
      expect(printed).not.toContain('VERIFIED ON-GRID');
      expect(printed).toContain('Verify This Report');
    });

    it('reports CIPC status honestly based on cipcVerified rather than always claiming full audit', async () => {
      await generator.generateReportPDF({ ...baseData, dataSource: 'live', cipcVerified: false });
      expect(textCalls().join(' | ')).toContain('CIPC corporate registration is not yet verified');

      await generator.generateReportPDF({ ...baseData, dataSource: 'live', cipcVerified: true });
      expect(textCalls().join(' | ')).toContain('CIPC corporate registration is active and on file');
    });

    it('embeds a real scannable QR code of the verification URL', async () => {
      await generator.generateReportPDF({ ...baseData, dataSource: 'live' });

      expect(addImageCalls()).toHaveLength(1);
      const [dataUrl, format] = addImageCalls()[0];
      expect(format).toBe('PNG');
      expect(dataUrl).toMatch(/^data:image\/png;base64,/);
      expect(saveCalls()).toHaveLength(1);
    });
  });
});
