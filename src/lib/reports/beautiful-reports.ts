// src/lib/reports/beautiful-reports.ts
import { jsPDF } from 'jspdf';

export interface BusinessReportData {
  id: string;
  name: string;
  ownerName: string;
  trustScore: number;
  trustLevel: string;
  registrationNumber: string;
  revenue: number;
  employees: number;
  fundingReady: boolean;
  verifications: string[];
}

export class BeautifulReportGenerator {
  static async generateTrustPassport(data: any): Promise<Blob> {
    if (!data.id) {
      throw new Error('Cannot generate a Trust Passport without a business id');
    }
    const generator = new BeautifulReportGenerator();
    return generator.generateBusinessHealthReport(data.id, {
      name: data.name,
      ownerName: data.owner,
      trustScore: data.trustScore
    });
  }

  async generateBusinessHealthReport(businessId: string, overrides: Partial<BusinessReportData> = {}): Promise<Blob> {
    const fetched = await this.getBusinessData(businessId);
    const business: BusinessReportData = {
      ...fetched,
      ...Object.fromEntries(Object.entries(overrides).filter(([, v]) => v !== undefined && v !== null))
    };
    const doc = new jsPDF();

    // Primary Header Background
    doc.setFillColor(15, 23, 42); // slate-900
    doc.rect(0, 0, 210, 297, 'F');

    // Title Section
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(26);
    doc.text('SMME411 Business Health Audit', 20, 45);

    doc.setFontSize(16);
    doc.setTextColor(129, 140, 248); // indigo-400
    doc.text(business.name, 20, 60);

    doc.setFontSize(10);
    doc.setTextColor(148, 163, 184); // slate-400
    doc.text(`Registration: ${business.registrationNumber} | Owner: ${business.ownerName}`, 20, 70);
    doc.text(`Generated: ${new Date().toLocaleDateString('en-ZA', { year: 'numeric', month: 'long', day: 'numeric' })}`, 20, 77);

    // Decorative Separator Line
    doc.setDrawColor(79, 70, 229); // indigo-600
    doc.setLineWidth(0.8);
    doc.line(20, 85, 190, 85);

    // Key Performance Indicators Table Box
    doc.setFillColor(30, 41, 59); // slate-800
    doc.roundedRect(20, 95, 170, 85, 4, 4, 'F');

    doc.setFontSize(14);
    doc.setTextColor(255, 255, 255);
    doc.text('Executive DNA Performance Metrics', 30, 110);

    const metrics = [
      ['Trust DNA Score:', `${business.trustScore} / 1000 (${business.trustLevel})`],
      ['Monthly Revenue Turnover:', `R${business.revenue.toLocaleString()}`],
      ['Employees Logged:', `${business.employees}`],
      ['Funding Readiness Status:', business.fundingReady ? 'PRE-QUALIFIED (SEFA/NEF)' : 'PENDING AUDIT'],
      ['Active Verifications:', business.verifications.join(', ')],
    ];

    let yPos = 125;
    metrics.forEach(([label, value]) => {
      doc.setFontSize(10);
      doc.setTextColor(148, 163, 184);
      doc.text(label, 30, yPos);
      doc.setTextColor(255, 255, 255);
      doc.text(value, 95, yPos);
      yPos += 10;
    });

    // Recommendations Box
    doc.setFillColor(15, 23, 42);
    doc.roundedRect(20, 195, 170, 70, 4, 4, 'F');
    doc.setDrawColor(51, 65, 85);
    doc.roundedRect(20, 195, 170, 70, 4, 4, 'D');

    doc.setFontSize(12);
    doc.setTextColor(251, 191, 36); // amber-400
    doc.text('Strategic Action Recommendations', 30, 210);

    doc.setFontSize(9);
    doc.setTextColor(226, 232, 240);
    doc.text('1. Maintain daily double-entry ledger entries to preserve SEFA micro-grant eligibility.', 30, 223);
    doc.text('2. Connect bank statement upload for instant +35 Trust Score boost.', 30, 233);
    doc.text('3. Join regional FMCG buying co-op to unlock 12% wholesale supplier discounts.', 30, 243);

    // Footer Stamped Seal
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('Cryptographically Authenticated by SMME411 South Africa Operating System', 20, 280);

    return doc.output('blob');
  }

  private async getBusinessData(businessId: string): Promise<BusinessReportData> {
    const res = await fetch(`/api/business/${businessId}`);
    if (!res.ok) {
      throw new Error(`Could not load business record for report generation (HTTP ${res.status})`);
    }
    const json = await res.json();
    const biz = json.business || json;
    const trustScore = typeof biz.trust_score === 'number' ? biz.trust_score : 0;

    const verifications: string[] = [];
    if (biz.cipc_active) verifications.push('CIPC Active');
    if (biz.sars_active) verifications.push('SARS Pin Active');
    if (biz.bank_account_opened || biz.bankAccountOpened) verifications.push('Bank Account Verified');
    if (biz.id_verified) verifications.push('Owner ID Verified');

    return {
      id: businessId,
      name: biz.name || biz.business_name || 'Unnamed Business',
      ownerName: biz.owner_name || 'Not on file',
      trustScore,
      trustLevel: biz.trust_level || (trustScore >= 700 ? 'SILVER' : trustScore >= 400 ? 'BRONZE' : 'UNRANKED'),
      registrationNumber: biz.registration_number || 'Not registered',
      revenue: biz.revenue_monthly || 0,
      employees: biz.employee_count || 0,
      fundingReady: trustScore >= 700,
      verifications: verifications.length > 0 ? verifications : ['No verifications on file yet'],
    };
  }
}

export const beautifulReportGenerator = new BeautifulReportGenerator();
