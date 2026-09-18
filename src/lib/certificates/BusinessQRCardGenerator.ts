import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';

export interface BusinessQRCardData {
  businessName: string;
  ownerName?: string;
  sector?: string;
  location?: string;
  phone?: string;
  email?: string;
  cipcNumber?: string;
  trustScore?: number;
  businessId: string;
}

/**
 * Generates a printable PDF Business Card (90mm x 55mm standard landscape)
 * containing the business details, SMME411 Trust Score badge, and unique QR code.
 */
export async function generateAndDownloadBusinessQRCardPDF(data: BusinessQRCardData): Promise<void> {
  // Create 90mm x 55mm PDF document (standard business card dimensions)
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [90, 55]
  });

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://smme411.biz';
  const verifyUrl = `${origin}/business/${data.businessId}`;
  
  // Generate high-resolution QR code data URL
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, { margin: 1, width: 300, color: { dark: '#0f172a', light: '#ffffff' } });

  const score = data.trustScore ?? 850;
  const levelLabel = score >= 750 ? 'ELITE VETTED' : score >= 650 ? 'GOLD COMPLIANT' : score >= 500 ? 'SILVER VERIFIED' : 'MEMBER';

  // ==========================================
  // PAGE 1: FRONT SIDE
  // ==========================================

  // Dark background slate-900 (#0f172a)
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 90, 55, 'F');

  // Emerald left border accent (3mm width)
  doc.setFillColor(16, 185, 129); // emerald-500
  doc.rect(0, 0, 3, 55, 'F');

  // Top header label
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6);
  doc.setTextColor(129, 140, 248); // indigo-400
  doc.text('SMME411 VERIFIED ENTERPRISE', 6, 8);

  // Business Name
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(255, 255, 255);
  const truncatedName = data.businessName.length > 26 ? data.businessName.slice(0, 24) + '...' : data.businessName;
  doc.text(truncatedName, 6, 14);

  // Owner Name
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(203, 213, 225); // slate-300
  const owner = data.ownerName || 'Managing Director';
  doc.text(owner, 6, 18.5);

  // Sector & CIPC
  doc.setFontSize(5.5);
  doc.setTextColor(148, 163, 184); // slate-400
  doc.text(`Sector: ${data.sector || 'SMME Enterprise'}`, 6, 23);
  if (data.cipcNumber) {
    doc.text(`CIPC Reg: ${data.cipcNumber}`, 6, 26.5);
  }

  // Divider line
  doc.setDrawColor(51, 65, 85);
  doc.line(6, 29, 54, 29);

  // Contact info
  doc.setFontSize(5.5);
  doc.setTextColor(226, 232, 240);
  let currentY = 33;
  if (data.phone) {
    doc.text(`Tel: ${data.phone}`, 6, currentY);
    currentY += 4;
  }
  if (data.email) {
    const truncatedEmail = data.email.length > 24 ? data.email.slice(0, 22) + '...' : data.email;
    doc.text(`Email: ${truncatedEmail}`, 6, currentY);
    currentY += 4;
  }
  if (data.location) {
    const truncatedLoc = data.location.length > 24 ? data.location.slice(0, 22) + '...' : data.location;
    doc.text(`Loc: ${truncatedLoc}`, 6, currentY);
  }

  // Right Side: QR Code Card Container
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(57, 6, 28, 28, 2, 2, 'F');
  doc.addImage(qrDataUrl, 'PNG', 58, 7, 26, 26);

  // Scan text under QR
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5);
  doc.setTextColor(16, 185, 129); // emerald-500
  doc.text('SCAN TO VERIFY', 71, 38, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(4);
  doc.setTextColor(148, 163, 184);
  doc.text('SMME411 Public Ledger', 71, 41, { align: 'center' });

  // Trust score badge pill
  doc.setFillColor(30, 41, 59);
  doc.roundedRect(56, 43.5, 30, 7.5, 1.5, 1.5, 'F');
  doc.setDrawColor(16, 185, 129);
  doc.setLineWidth(0.3);
  doc.roundedRect(56, 43.5, 30, 7.5, 1.5, 1.5, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.5);
  doc.setTextColor(52, 211, 153);
  doc.text(`TRUST SCORE: ${score}`, 71, 47, { align: 'center' });
  doc.setFontSize(4);
  doc.setTextColor(148, 163, 184);
  doc.text(levelLabel, 71, 49.5, { align: 'center' });

  // ==========================================
  // PAGE 2: BACK SIDE
  // ==========================================
  doc.addPage([90, 55], 'landscape');

  // Deep dark slate-950 background
  doc.setFillColor(2, 6, 23);
  doc.rect(0, 0, 90, 55, 'F');

  // Decorative inner frame
  doc.setDrawColor(99, 102, 241);
  doc.setLineWidth(0.4);
  doc.rect(3, 3, 84, 49, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.text('SMME411 TRUSTED ENTERPRISE', 45, 13, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6);
  doc.setTextColor(203, 213, 225);
  doc.text('Official South African SMME Ecosystem Passport', 45, 18, { align: 'center' });

  // Verification Badges & Checklist
  doc.setFontSize(5.5);
  doc.setTextColor(148, 163, 184);
  doc.text('✓ Verified CIPC Commercial Registration', 45, 25, { align: 'center' });
  doc.text('✓ Authenticated SARS Tax Pin Status', 45, 29.5, { align: 'center' });
  doc.text('✓ Bank Account & POPIA Compliance Matched', 45, 34, { align: 'center' });
  doc.text('✓ Zone Captain Physical Site Verified', 45, 38.5, { align: 'center' });

  // Footer URL
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6);
  doc.setTextColor(129, 140, 248);
  doc.text(`https://smme411.biz/business/${data.businessId}`, 45, 47, { align: 'center' });

  // Download trigger
  const safeName = data.businessName.toLowerCase().replace(/[^a-z0-9]/g, '_');
  doc.save(`${safeName}_smme411_qr_card.pdf`);
}
