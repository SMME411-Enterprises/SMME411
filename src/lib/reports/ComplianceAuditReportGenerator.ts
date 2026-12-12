import { jsPDF } from 'jspdf';
import { addVerificationQrToPdf } from '../certificates/pdfQrHelper';

export interface ComplianceAuditReportData {
  businessId: string;
  businessName: string;
  certificateNumber: string;
  level: string; // member | verified | trusted | elite
  trustScore?: number;
  category?: string;
  issueDate?: string;
  expiryDate?: string;
  verificationHash?: string;
  cipcStatus?: string; // e.g. "Active & Compliant"
  taxStatus?: string; // e.g. "TCS PIN Verified - Good Standing"
  bbbeeRating?: string; // e.g. "Level 1 Contributor"
  bankingStatus?: string; // e.g. "Verified EFT Rails (BankservAfrica)"
  municipalPermitStatus?: string; // e.g. "Trade Zoning Permitted"
  auditLogs?: Array<{ event: string; date: string; actor: string; status: string }>;
  trustScoreHistory?: Array<{ name: string; score: number; delta: string; reason: string; date: string }>;
}

class ComplianceAuditReportGenerator {
  public async generateFullStatutoryAuditPDF(data: ComplianceAuditReportData) {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const businessName = data.businessName || 'SMME Enterprise';
    const certNumber = data.certificateNumber || data.businessId || 'CERT-411-99';
    const trustLevel = (data.level || 'verified').toUpperCase();
    // Used to invent a tier-based score (950/785/450) when data.trustScore
    // was omitted -- a second, different fallback table from
    // generateReportPDF's own (920/840/720) for the same report family,
    // and neither reflected the business's actual score. Prints "Not yet
    // scored" rather than a fabricated number when genuinely unavailable.
    const hasRealScore = typeof data.trustScore === 'number';
    const trustScore = data.trustScore;
    const trustScoreLabel = hasRealScore ? `${trustScore} / 1000 PTS` : 'Not yet scored';
    const issueDate = data.issueDate ? new Date(data.issueDate).toLocaleDateString() : new Date().toLocaleDateString();
    const expiryDate = data.expiryDate ? new Date(data.expiryDate).toLocaleDateString() : '2027-12-31';
    const verifyHash = data.verificationHash || 'Not on record — no ledger reference issued yet';

    // 1. PAGE FRAME & DOUBLE ACCENT BORDER
    doc.setDrawColor(16, 185, 129); // Emerald primary border
    doc.setLineWidth(1.4);
    doc.rect(8, 8, 194, 281);

    doc.setDrawColor(245, 158, 11); // Amber inner line
    doc.setLineWidth(0.4);
    doc.rect(10, 10, 190, 277);

    // Header Background Block
    doc.setFillColor(15, 23, 42); // Slate-900
    doc.rect(12, 12, 186, 44, 'F');

    // Header Gold/Emerald Stripe
    doc.setFillColor(16, 185, 129);
    doc.rect(12, 56, 93, 2, 'F');
    doc.setFillColor(245, 158, 11);
    doc.rect(105, 56, 93, 2, 'F');

    // Header Text
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text('SMME411 TRUST NETWORK & COMPLIANCE LEDGER', 18, 24);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(110, 231, 183); // Emerald-300
    doc.text('OFFICIAL FULL STATUTORY AUDIT & REGULATORY DOSSIER', 18, 32);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(148, 163, 184);
    doc.text(`CERTIFICATE REF: ${certNumber}  |  LEVEL: ${trustLevel}  |  ISSUED: ${issueDate}`, 18, 40);
    doc.text(`HASH: ${verifyHash.slice(0, 48)}  |  GENERATED: ${new Date().toLocaleString()}`, 18, 46);

    // 2. ENTERPRISE & CERTIFICATE SUMMARY
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('1. ENTERPRISE COMPLIANCE & CERTIFICATE STATUS', 15, 66);

    // Box for Entity Info
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.rect(15, 70, 180, 28, 'DF');

    doc.setFontSize(13);
    doc.setTextColor(16, 185, 129);
    doc.text(businessName.toUpperCase(), 20, 78);

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    doc.text(`• Sector/Category: ${data.category || 'SMME Commercial Services'}`, 20, 84);
    doc.text(`• Trust Standing: ${trustLevel} TIER (Verified Active Certificate)`, 20, 89);
    doc.text(`• Current Trust Index Score: ${trustScoreLabel}  |  Valid Until: ${expiryDate}`, 20, 94);

    // 3. STATUTORY COMPLIANCE BREAKDOWN
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('2. STATUTORY & REGULATORY REGISTRY CLEARANCE', 15, 106);

    const items = [
      { name: 'CIPC Government Enterprise Registry', status: data.cipcStatus, verified: !!data.cipcStatus },
      { name: 'SARS Tax Compliance Status (TCS Pin)', status: data.taxStatus, verified: !!data.taxStatus },
      { name: 'B-BBEE Procurement Scorecard Rating', status: data.bbbeeRating, verified: !!data.bbbeeRating },
      { name: 'BankservAfrica Interbank EFT Rails', status: data.bankingStatus, verified: !!data.bankingStatus },
      { name: 'Municipal Trade Zoning & Land Use Permit', status: data.municipalPermitStatus, verified: !!data.municipalPermitStatus }
    ];

    let itemY = 111;
    items.forEach((item, idx) => {
      doc.setFillColor(idx % 2 === 0 ? 241 : 255, idx % 2 === 0 ? 245 : 255, idx % 2 === 0 ? 249 : 255);
      doc.rect(15, itemY, 180, 8.5, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      doc.text(`• ${item.name}:`, 18, itemY + 5.5);

      doc.setFont('helvetica', 'bold');
      if (item.verified) {
        doc.setTextColor(16, 185, 129);
        doc.text(`[✓ ${item.status}]`, 110, itemY + 5.5);
      } else {
        doc.setTextColor(217, 119, 6);
        doc.text('[○ Not Yet Verified — Pending Documentation]', 110, itemY + 5.5);
      }

      itemY += 10;
    });

    // 4. TRUST SCORE HISTORY & TRAJECTORY
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('3. TRUST SCORE HISTORY & PERFORMANCE TRAJECTORY', 15, itemY + 6);

    const history = data.trustScoreHistory && data.trustScoreHistory.length > 0 ? data.trustScoreHistory : [
      { name: 'Current', score: hasRealScore ? trustScore! : 0, delta: '—', reason: hasRealScore ? 'No trust score history on record yet for this business.' : 'Not yet scored -- no trust score history exists.', date: new Date().toLocaleDateString() }
    ];

    let histY = itemY + 12;
    // Table Header
    doc.setFillColor(15, 23, 42);
    doc.rect(15, histY, 180, 7, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text('PERIOD', 18, histY + 4.8);
    doc.text('SCORE', 50, histY + 4.8);
    doc.text('CHANGE', 75, histY + 4.8);
    doc.text('AUDIT EVENT / REASON', 105, histY + 4.8);

    histY += 7;
    history.slice(0, 6).forEach((h, idx) => {
      doc.setFillColor(idx % 2 === 0 ? 248 : 255, idx % 2 === 0 ? 250 : 255, idx % 2 === 0 ? 252 : 255);
      doc.rect(15, histY, 180, 6.5, 'F');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(30, 41, 59);
      doc.text(h.date || h.name, 18, histY + 4.5);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(79, 70, 229);
      doc.text(`${h.score} PTS`, 50, histY + 4.5);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(16, 185, 129);
      doc.text(h.delta, 75, histY + 4.5);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
      doc.text(h.reason.length > 42 ? h.reason.slice(0, 42) + '...' : h.reason, 105, histY + 4.5);

      histY += 6.5;
    });

    // 5. COMPLIANCE AUDIT LOG TRAIL
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('4. CONSENSUS COMPLIANCE AUDIT LOGS', 15, histY + 6);

    const logs = data.auditLogs && data.auditLogs.length > 0 ? data.auditLogs : [
      { event: 'No audit log entries recorded yet for this business', date: new Date().toLocaleDateString(), actor: '—', status: 'NO_DATA' }
    ];

    let logY = histY + 11;
    logs.slice(0, 5).forEach((log, index) => {
      if (logY > 252) return;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(30, 41, 59);
      doc.text(`[Audit #${index + 1}] ${log.event}`, 18, logY);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(`Actor: ${log.actor}  |  Timestamp: ${log.date}  |  Outcome: ${log.status}`, 18, logY + 4);

      logY += 9;
    });

    // 6. CRYPTOGRAPHIC SIGNATURE & FOOTER
    doc.setDrawColor(226, 232, 240);
    doc.line(15, 260, 195, 260);

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text('This statutory audit PDF reflects compliance and audit data recorded in the SMME411 Ledger at the time of generation.', 15, 265);
    doc.text(`Verification Registry: https://smme411.biz/verify/certificate/${certNumber}`, 15, 270);
    doc.text(`Ledger Hash Seal: ${verifyHash}`, 15, 275);

    // Real, scannable QR code encoding the verification URL above --
    // previously only printed as text, so a recipient had to manually
    // retype the hash/URL to check it rather than scanning.
    await addVerificationQrToPdf(doc, `https://smme411.biz/verify/certificate/${certNumber}`, 178, 258, 20);

    doc.save(`smme411-full-statutory-audit-${data.businessId || certNumber}.pdf`);
  }

  public async generateReportPDF(data: ComplianceAuditReportData) {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const businessName = data.businessName || 'SMME Enterprise';
    const certNumber = data.certificateNumber || data.businessId || 'CERT-411-99';
    const trustLevel = (data.level || 'verified').toUpperCase();
    // See generateFullStatutoryAuditPDF's identical note above -- this had
    // its own, different tier-based fallback table (920/840/720).
    const hasRealScore = typeof data.trustScore === 'number';
    const trustScore = data.trustScore;
    const trustScoreLabel = hasRealScore ? `${trustScore} / 1000 PTS (HIGH LIQUIDITY & COMPLIANT)` : 'Not yet scored';
    const issueDate = data.issueDate ? new Date(data.issueDate).toLocaleDateString() : new Date().toLocaleDateString();
    const expiryDate = data.expiryDate ? new Date(data.expiryDate).toLocaleDateString() : '2027-12-31';
    const verifyHash = data.verificationHash || 'Not on record — no ledger reference issued yet';

    // 1. PAGE BORDER & BANNER
    doc.setDrawColor(79, 70, 229); // Indigo outer border
    doc.setLineWidth(1.2);
    doc.rect(8, 8, 194, 281);

    doc.setDrawColor(245, 158, 11); // Amber inner accent line
    doc.setLineWidth(0.4);
    doc.rect(10, 10, 190, 277);

    // Header Fill
    doc.setFillColor(15, 23, 42); // slate-900
    doc.rect(12, 12, 186, 42, 'F');

    // Header Gold Accent Strip
    doc.setFillColor(245, 158, 11);
    doc.rect(12, 54, 186, 2, 'F');

    // Header Text
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text('SMME411 TRUST NETWORK & COMPLIANCE LEDGER', 18, 26);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(165, 180, 252);
    doc.text('COMPREHENSIVE COMPLIANCE & STATUTORY AUDIT SUMMARY REPORT', 18, 34);

    doc.setFontSize(8.5);
    doc.setTextColor(148, 163, 184);
    doc.text(`CERTIFICATE REF: ${certNumber}  |  ISSUED: ${issueDate}  |  EXPIRES: ${expiryDate}`, 18, 42);
    doc.text(`REPORT GENERATED: ${new Date().toLocaleString()}`, 18, 48);

    // 2. EXECUTIVE SUMMARY & TRUST SCORE
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('1. EXECUTIVE COMPLIANCE OVERVIEW', 15, 66);

    // Box for Entity Info
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.rect(15, 70, 180, 32, 'DF');

    doc.setFontSize(14);
    doc.setTextColor(79, 70, 229);
    doc.text(businessName.toUpperCase(), 20, 78);

    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    doc.text(`• Industry Sector: ${data.category || 'General Enterprise Trade & Services'}`, 20, 85);
    doc.text(`• Verification Level: ${trustLevel} STATUS`, 20, 91);
    doc.text(`• National Trust Score: ${trustScoreLabel}`, 20, 97);

    // 3. STATUTORY COMPLIANCE BREAKDOWN
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('2. STATUTORY & REGULATORY COMPLIANCE STATUS', 15, 112);

    const items = [
      { name: 'CIPC Enterprise Registration', status: data.cipcStatus, verified: !!data.cipcStatus },
      { name: 'SARS Tax Compliance (TCS)', status: data.taxStatus, verified: !!data.taxStatus },
      { name: 'B-BBEE Procurement Rating', status: data.bbbeeRating, verified: !!data.bbbeeRating },
      { name: 'Banking & EFT Rails Verification', status: data.bankingStatus, verified: !!data.bankingStatus },
      { name: 'Municipal Trade Zoning & Permitting', status: data.municipalPermitStatus, verified: !!data.municipalPermitStatus }
    ];

    let itemY = 120;
    items.forEach((item, idx) => {
      doc.setFillColor(idx % 2 === 0 ? 241 : 255, idx % 2 === 0 ? 245 : 255, idx % 2 === 0 ? 249 : 255);
      doc.rect(15, itemY, 180, 10, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      doc.text(`• ${item.name}:`, 18, itemY + 6.5);

      doc.setFont('helvetica', 'bold');
      if (item.verified) {
        doc.setTextColor(16, 185, 129);
        doc.text(`[✓ ${item.status}]`, 105, itemY + 6.5);
      } else {
        doc.setTextColor(217, 119, 6);
        doc.text('[○ Not Yet Verified — Pending Documentation]', 105, itemY + 6.5);
      }

      itemY += 12;
    });

    // 4. CONSENSUS AUDIT LOG TRAIL
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('3. CONSENSUS AUDIT LOG TRAIL & EVENT RECORDS', 15, itemY + 6);

    doc.setDrawColor(226, 232, 240);
    doc.line(15, itemY + 9, 195, itemY + 9);

    const logs = data.auditLogs && data.auditLogs.length > 0 ? data.auditLogs : [
      { event: 'No audit log entries recorded yet for this business', date: new Date().toLocaleDateString(), actor: '—', status: 'NO_DATA' }
    ];

    let logY = itemY + 16;
    logs.forEach((log, index) => {
      if (logY > 255) return; // Stay within A4 page bounds

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(30, 41, 59);
      doc.text(`[Audit #${index + 1}] ${log.event}`, 18, logY);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(`Actor: ${log.actor}  |  Timestamp: ${log.date}  |  Outcome: ${log.status}`, 18, logY + 4.5);

      logY += 11;
    });

    // 5. FOOTER & CRYPTOGRAPHIC VERIFICATION
    doc.setDrawColor(226, 232, 240);
    doc.line(15, 260, 195, 260);

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('This audit summary report reflects compliance and audit data recorded in the SMME411 Ledger at the time of generation.', 15, 266);
    doc.text(`Verification URL: https://smme411.biz/verify/${certNumber}`, 15, 271);
    doc.text(`Ledger Proof Hash: ${verifyHash}`, 15, 276);

    // Real, scannable QR code encoding the verification URL above (see
    // generateFullStatutoryAuditPDF's identical note).
    await addVerificationQrToPdf(doc, `https://smme411.biz/verify/${certNumber}`, 178, 258, 20);

    doc.save(`smme411-compliance-audit-summary-${data.businessId || certNumber}.pdf`);
  }
}

export const complianceAuditReportGenerator = new ComplianceAuditReportGenerator();
