// src/lib/certificates/VerificationQrGenerator.ts
import QRCode from 'qrcode';

export interface VerificationQrData {
  businessName: string;
  certificateNumber: string;
  trustLevel?: string;
  trustScore?: number;
  verificationHash?: string;
  issueDate?: string;
  expiryDate?: string;
  verifyUrl?: string;
  // Real per-source verification status (src/lib/verification/VerifiedDNA.ts).
  // These printable/shareable images must never claim a compliance status
  // that wasn't actually confirmed.
  cipcVerified?: boolean;
  sarsVerified?: boolean;
  bankVerified?: boolean;
}

/**
 * Generates a high-resolution, print-ready PNG canvas for physical printing.
 * Perfect for storefront stickers, POS counters, invoices, and physical printouts.
 */
export async function generateVerificationQrCanvas(data: VerificationQrData): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  canvas.width = 1000;
  canvas.height = 1200;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context not available');

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://smme411.biz';
  const canonicalUrl = data.verifyUrl || `${origin}/verify/certificate/${data.certificateNumber}`;
  const businessName = (data.businessName || 'Verified Enterprise').toUpperCase();
  const trustLevel = (data.trustLevel || 'VERIFIED').toUpperCase();
  const certNumber = data.certificateNumber || 'CERT-411-TRUST';
  // A missing/zero trustScore used to fall back to 850 -- a fabricated
  // high score printed onto a real, downloadable/printable PNG.
  const hasScore = typeof data.trustScore === 'number' && data.trustScore > 0;
  const trustScore = hasScore ? (data.trustScore as number) : 0;

  // 1. Crisp White Background with Micro Grid Border
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Outer Border (Navy Slate & Gold)
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 14;
  ctx.strokeRect(30, 30, canvas.width - 60, canvas.height - 60);

  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 48, canvas.width - 96, canvas.height - 96);

  // 2. Top Header Banner Box
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.roundRect(48, 48, canvas.width - 96, 170, [0, 0, 0, 0]);
  ctx.fill();

  // Header Subtitle
  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('SMME411 TRUST NETWORK • PUBLIC VERIFICATION', canvas.width / 2, 95);

  // Header Title
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 34px sans-serif';
  ctx.fillText('PUBLIC LEDGER VERIFICATION QR', canvas.width / 2, 142);

  // Subtitle Tag -- no cryptographic signature is rendered on this image
  // (verificationHash is not displayed here), so this must not claim one.
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('SCAN TO VIEW LIVE VERIFICATION STATUS', canvas.width / 2, 182);

  // 3. Business Name & Certificate Details
  ctx.fillStyle = '#0f172a';
  ctx.font = '900 42px sans-serif';
  const truncatedName = businessName.length > 28 ? businessName.substring(0, 26) + '...' : businessName;
  ctx.fillText(truncatedName, canvas.width / 2, 275);

  ctx.fillStyle = '#475569';
  ctx.font = 'bold 22px monospace';
  ctx.fillText(`CERTIFICATE ID: ${certNumber}`, canvas.width / 2, 315);

  // Trust Level Pill Badge
  let badgeColor = '#10b981'; // Emerald
  if (trustLevel.includes('ELITE')) badgeColor = '#7c3aed'; // Purple
  else if (trustLevel.includes('TRUSTED')) badgeColor = '#d97706'; // Amber

  const pillWidth = 420;
  const pillHeight = 52;
  const pillX = canvas.width / 2 - pillWidth / 2;
  const pillY = 345;

  ctx.fillStyle = badgeColor;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillWidth, pillHeight, 26);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(hasScore ? `🛡️ ${trustLevel} LEVEL (${trustScore} PTS)` : `🛡️ ${trustLevel} LEVEL (NOT YET SCORED)`, canvas.width / 2, pillY + 34);

  // 4. Generate QR Code Matrix in Canvas
  const qrSize = 480;
  const qrX = canvas.width / 2 - qrSize / 2;
  const qrY = 430;

  // Background Box for QR code
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(qrX - 16, qrY - 16, qrSize + 32, qrSize + 32, 24);
  ctx.fill();
  ctx.stroke();

  // Draw real QR Code using qrcode library
  const qrDataUrl = await QRCode.toDataURL(canonicalUrl, {
    width: qrSize,
    margin: 1,
    errorCorrectionLevel: 'H',
    color: {
      dark: '#0f172a',
      light: '#ffffff'
    }
  });

  await new Promise<void>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, qrX, qrY, qrSize, qrSize);
      resolve();
    };
    img.onerror = reject;
    img.src = qrDataUrl;
  });

  // 5. Instruction & Call to Action
  ctx.fillStyle = '#0f172a';
  ctx.font = '900 24px sans-serif';
  ctx.fillText('SCAN WITH SMARTPHONE CAMERA TO VERIFY', canvas.width / 2, 995);

  ctx.fillStyle = '#64748b';
  ctx.font = 'normal 18px sans-serif';
  ctx.fillText('Instantly checks live CIPC status, SARS Tax standing, and ledger validity.', canvas.width / 2, 1030);

  // Verification URL Box
  ctx.fillStyle = '#f1f5f9';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.5;
  const urlBoxW = 760;
  const urlBoxH = 46;
  ctx.beginPath();
  ctx.roundRect(canvas.width / 2 - urlBoxW / 2, 1060, urlBoxW, urlBoxH, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#4338ca';
  ctx.font = 'bold 18px monospace';
  const displayUrl = canonicalUrl.length > 52 ? canonicalUrl.substring(0, 50) + '...' : canonicalUrl;
  ctx.fillText(displayUrl, canvas.width / 2, 1090);

  // Footer Tagline
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('POWERED BY SMME411 TRUST NETWORK • REPUBLIC OF SOUTH AFRICA', canvas.width / 2, 1145);

  return canvas;
}

/**
 * Downloads a high-resolution PNG of the business's public verification QR code for physical printing.
 */
export async function downloadVerificationQrPng(data: VerificationQrData): Promise<void> {
  const canvas = await generateVerificationQrCanvas(data);
  const dataUrl = canvas.toDataURL('image/png');
  const safeName = (data.businessName || 'Business').replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeCert = (data.certificateNumber || 'CERT').replace(/[^a-zA-Z0-9_-]/g, '_');
  
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `Verification_QR_${safeName}_${safeCert}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Generates a 1200 x 630 px landscape "Certified Trusted Business" social media share image.
 * Tailored for LinkedIn, WhatsApp, Facebook, X, and Instagram.
 */
export async function generateCertifiedTrustedBusinessSocialCard(data: VerificationQrData): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context not available');

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://smme411.biz';
  const canonicalUrl = data.verifyUrl || `${origin}/verify/certificate/${data.certificateNumber}`;
  const businessName = (data.businessName || 'Verified SMME Enterprise').toUpperCase();
  const trustLevel = (data.trustLevel || 'VERIFIED').toUpperCase();
  const certNumber = data.certificateNumber || 'CERT-411-TRUST';
  const hasScore = typeof data.trustScore === 'number' && data.trustScore > 0;
  const trustScore = hasScore ? (data.trustScore as number) : 0;

  // 1. Background Gradient (Deep Navy Slate to Obsidian)
  const bgGrad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  bgGrad.addColorStop(0, '#020617'); // slate-950
  bgGrad.addColorStop(0.5, '#0f172a'); // slate-900
  bgGrad.addColorStop(1, '#020617');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Geometric Ambient Background Shapes
  ctx.fillStyle = 'rgba(99, 102, 241, 0.08)'; // Indigo glow
  ctx.beginPath();
  ctx.arc(200, 150, 280, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(16, 185, 129, 0.08)'; // Emerald glow
  ctx.beginPath();
  ctx.arc(1000, 480, 240, 0, Math.PI * 2);
  ctx.fill();

  // 2. Outer Framing & Accent Lines
  ctx.strokeStyle = '#f59e0b'; // Gold outer stroke
  ctx.lineWidth = 8;
  ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

  ctx.strokeStyle = 'rgba(99, 102, 241, 0.4)';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, canvas.width - 72, canvas.height - 72);

  // 3. Left Content Area (Width: ~750px)
  const leftX = 64;

  // Top Badge: SMME411 Trust Seal
  ctx.fillStyle = 'rgba(245, 158, 11, 0.15)';
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(leftX, 58, 380, 36, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fbbf24';
  ctx.font = '900 14px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('⭐ SMME411 OFFICIALLY CERTIFIED', leftX + 16, 81);

  // Main Header Title: "CERTIFIED TRUSTED BUSINESS"
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 44px sans-serif';
  ctx.fillText('CERTIFIED TRUSTED BUSINESS', leftX, 150);

  // Business Name
  ctx.fillStyle = '#38bdf8'; // Sky blue / Cyan
  ctx.font = '900 36px sans-serif';
  const displayBizName = businessName.length > 25 ? businessName.substring(0, 23) + '...' : businessName;
  ctx.fillText(displayBizName, leftX, 205);

  // Certificate ID & Category
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 18px monospace';
  ctx.fillText(`CERTIFICATE ID: ${certNumber}`, leftX, 245);

  // Divider Line
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(leftX, 268);
  ctx.lineTo(leftX + 640, 268);
  ctx.stroke();

  // Verification Highlights Grid (3 Pills on Left) -- these used to be
  // hardcoded "✓ ... VERIFIED" claims shown for every business regardless
  // of real status, including a "POPIA SECURE LEDGER CONSENSUS PROOF" pill
  // for which no verification source of that kind exists anywhere in this
  // codebase (see src/lib/verification/VerifiedDNA.ts's real source types:
  // cipc, bank, sars, gps, photo, utility). Each pill now reflects the real
  // per-source status passed in, defaulting to "not yet verified".
  const pills = [
    { label: data.cipcVerified ? '✓ CIPC REGISTRATION VERIFIED' : '○ CIPC Registration Not Yet Verified', color: data.cipcVerified ? '#10b981' : '#64748b' },
    { label: data.sarsVerified ? '✓ SARS TAX STATUS VERIFIED' : '○ SARS Tax Status Not Yet Verified', color: data.sarsVerified ? '#10b981' : '#64748b' },
    { label: data.bankVerified ? '✓ BANK ACCOUNT VERIFIED' : '○ Bank Account Not Yet Verified', color: data.bankVerified ? '#38bdf8' : '#64748b' }
  ];

  pills.forEach((p, idx) => {
    const yPos = 310 + idx * 42;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(leftX, yPos - 22, 480, 32, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = p.color;
    ctx.font = 'bold 14px monospace';
    ctx.fillText(p.label, leftX + 14, yPos);
  });

  // Trust Score & Level Banner Box (Bottom Left)
  let levelColor = '#10b981';
  if (trustLevel.includes('ELITE')) levelColor = '#a855f7';
  else if (trustLevel.includes('TRUSTED')) levelColor = '#f59e0b';

  ctx.fillStyle = 'rgba(30, 27, 75, 0.85)';
  ctx.strokeStyle = levelColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(leftX, 455, 640, 105, 16);
  ctx.fill();
  ctx.stroke();

  // Inside Trust Banner
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('TRUST LEVEL STANDING', leftX + 24, 490);
  ctx.fillText('LEDGER TRUST SCORE', leftX + 380, 490);

  ctx.fillStyle = levelColor;
  ctx.font = '900 28px sans-serif';
  ctx.fillText(`${trustLevel} LEVEL`, leftX + 24, 532);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 28px monospace';
  ctx.fillText(hasScore ? `${trustScore} / 1000 PTS` : 'NOT YET SCORED', leftX + 380, 532);

  // 4. Right QR Code & Seal Card Container
  const rightCardX = 770;
  const rightCardY = 60;
  const rightCardW = 370;
  const rightCardH = 500;

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(rightCardX, rightCardY, rightCardW, rightCardH, 24);
  ctx.fill();

  // Top header inside QR white card
  ctx.fillStyle = '#0f172a';
  ctx.font = '900 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SCAN TO VERIFY CREDENTIAL', rightCardX + rightCardW / 2, rightCardY + 40);

  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('LIVE ON-GRID REGISTRY', rightCardX + rightCardW / 2, rightCardY + 62);

  // Generate QR Code inside card
  const qrSocialSize = 270;
  const qrSocialX = rightCardX + (rightCardW - qrSocialSize) / 2;
  const qrSocialY = rightCardY + 80;

  const qrSocialDataUrl = await QRCode.toDataURL(canonicalUrl, {
    width: qrSocialSize,
    margin: 1,
    errorCorrectionLevel: 'H',
    color: {
      dark: '#0f172a',
      light: '#ffffff'
    }
  });

  await new Promise<void>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, qrSocialX, qrSocialY, qrSocialSize, qrSocialSize);
      resolve();
    };
    img.onerror = reject;
    img.src = qrSocialDataUrl;
  });

  // Stamp badge at bottom of right card
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('OFFICIAL SMME411 PASSPORT', rightCardX + rightCardW / 2, rightCardY + 385);

  ctx.fillStyle = '#4f46e5';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('smme411.biz/verify', rightCardX + rightCardW / 2, rightCardY + 410);

  // South African Flag Accent Bar (Green, Gold, Red, Blue, Black, White)
  const barY = rightCardY + 440;
  const barW = rightCardW - 40;
  const barX = rightCardX + 20;
  ctx.fillStyle = '#007a3d';
  ctx.fillRect(barX, barY, barW, 6);
  ctx.fillStyle = '#ffb612';
  ctx.fillRect(barX + barW * 0.35, barY, barW * 0.3, 6);

  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 10px monospace';
  ctx.fillText('SOUTH AFRICAN BUSINESS DIRECTORY', rightCardX + rightCardW / 2, rightCardY + 472);

  return canvas;
}

/**
 * Downloads the pre-generated 'Certified Trusted Business' social card as a PNG image file.
 */
export async function downloadCertifiedTrustedBusinessSocialCardPng(data: VerificationQrData): Promise<void> {
  const canvas = await generateCertifiedTrustedBusinessSocialCard(data);
  const dataUrl = canvas.toDataURL('image/png');
  const safeName = (data.businessName || 'Business').replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeCert = (data.certificateNumber || 'CERT').replace(/[^a-zA-Z0-9_-]/g, '_');

  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `Certified_Trusted_Business_${safeName}_${safeCert}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
