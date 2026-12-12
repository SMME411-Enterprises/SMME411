import { capturedPdfInstances } from './pdfSpyHelper';
import { complianceAuditReportGenerator } from '../../../src/lib/reports/ComplianceAuditReportGenerator';

describe('ComplianceAuditReportGenerator', () => {
  beforeEach(() => {
    capturedPdfInstances.length = 0;
  });

  const instance = () => capturedPdfInstances[capturedPdfInstances.length - 1];
  const textCalls = () => instance().text.mock.calls.map((call: any[]) => String(call[0]));
  const addImageCalls = () => instance().addImage.mock.calls;
  const saveCalls = () => instance().save.mock.calls;

  describe('generateFullStatutoryAuditPDF', () => {
    it('prints "Not yet scored" instead of fabricating a tier-based score when trustScore is omitted', async () => {
      await complianceAuditReportGenerator.generateFullStatutoryAuditPDF({
        businessId: 'biz-1',
        businessName: 'Gugulethu Trader',
        certificateNumber: 'CERT-1',
        level: 'verified'
      });

      const printed = textCalls().join(' | ');
      expect(printed).toContain('Not yet scored');
      expect(printed).not.toMatch(/950 \/ 1000|785 \/ 1000|450 \/ 1000/);
    });

    it('prints the real trust score when provided', async () => {
      await complianceAuditReportGenerator.generateFullStatutoryAuditPDF({
        businessId: 'biz-1',
        businessName: 'Gugulethu Trader',
        certificateNumber: 'CERT-1',
        level: 'trusted',
        trustScore: 612
      });

      expect(textCalls().join(' | ')).toContain('612 / 1000 PTS');
    });

    it('marks statutory items as not yet verified when their status fields are absent', async () => {
      await complianceAuditReportGenerator.generateFullStatutoryAuditPDF({
        businessId: 'biz-1',
        businessName: 'Gugulethu Trader',
        certificateNumber: 'CERT-1',
        level: 'verified'
      });

      const printed = textCalls();
      const pendingCount = printed.filter((t) => t.includes('Not Yet Verified')).length;
      expect(pendingCount).toBe(5);
    });

    it('marks a statutory item as verified once its real status is supplied', async () => {
      await complianceAuditReportGenerator.generateFullStatutoryAuditPDF({
        businessId: 'biz-1',
        businessName: 'Gugulethu Trader',
        certificateNumber: 'CERT-1',
        level: 'verified',
        cipcStatus: 'Active & Compliant'
      });

      const printed = textCalls();
      expect(printed.some((t) => t.includes('[✓ Active & Compliant]'))).toBe(true);
      expect(printed.filter((t) => t.includes('Not Yet Verified')).length).toBe(4);
    });

    it('embeds a real scannable QR code of the verification URL', async () => {
      await complianceAuditReportGenerator.generateFullStatutoryAuditPDF({
        businessId: 'biz-1',
        businessName: 'Gugulethu Trader',
        certificateNumber: 'CERT-1',
        level: 'verified'
      });

      expect(addImageCalls()).toHaveLength(1);
      const [dataUrl, format] = addImageCalls()[0];
      expect(format).toBe('PNG');
      expect(dataUrl).toMatch(/^data:image\/png;base64,/);
      expect(saveCalls()).toHaveLength(1);
    });
  });

  describe('generateReportPDF', () => {
    it('prints "Not yet scored" instead of fabricating a tier-based score when trustScore is omitted', async () => {
      await complianceAuditReportGenerator.generateReportPDF({
        businessId: 'biz-2',
        businessName: 'Khayelitsha Stores',
        certificateNumber: 'CERT-2',
        level: 'member'
      });

      const printed = textCalls().join(' | ');
      expect(printed).toContain('Not yet scored');
      expect(printed).not.toMatch(/920 \/ 1000|840 \/ 1000|720 \/ 1000/);
    });

    it('prints the real trust score when provided', async () => {
      await complianceAuditReportGenerator.generateReportPDF({
        businessId: 'biz-2',
        businessName: 'Khayelitsha Stores',
        certificateNumber: 'CERT-2',
        level: 'elite',
        trustScore: 940
      });

      expect(textCalls().join(' | ')).toContain('940 / 1000 PTS');
    });

    it('embeds a real scannable QR code of the verification URL', async () => {
      await complianceAuditReportGenerator.generateReportPDF({
        businessId: 'biz-2',
        businessName: 'Khayelitsha Stores',
        certificateNumber: 'CERT-2',
        level: 'member'
      });

      expect(addImageCalls()).toHaveLength(1);
      expect(saveCalls()).toHaveLength(1);
    });
  });
});
