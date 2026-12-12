import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';

export interface QrPosterParams {
  businessName: string;
  certificateNumber: string;
  trustLevel?: string;
  verifyUrl?: string;
  issueDate?: string;
  format?: 'pdf' | 'png';
  // Real CIPC/SARS verification status -- when omitted, the poster
  // doesn't claim either (see drawStorefrontPosterToCanvas, which used to
  // print "CIPC REGISTRATION • SARS TAX COMPLIANCE" unconditionally for
  // every business regardless of actual status).
  cipcVerified?: boolean;
  sarsVerified?: boolean;
  onNotification?: (message: string, type: 'success' | 'info' | 'alert') => void;
}

/**
 * Helper to render the storefront poster onto a high-res canvas (1200 x 1600 px).
 */
async function drawStorefrontPosterToCanvas({
  businessName,
  certificateNumber,
  trustLevel = 'ELITE',
  verifyUrl,
  issueDate,
  cipcVerified,
  sarsVerified,
}: Omit<QrPosterParams, 'onNotification' | 'format'>): Promise<HTMLCanvasElement | null> {
  const canonicalUrl = verifyUrl || `https://smme411.biz/verify/certificate/${certificateNumber}`;
  
  // Create high-res canvas (1200 x 1600 px) for crisp printing on storefront windows
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 1600;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // 1. Background Fill - Premium Deep Dark Slate Gradient
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, '#090d16');
  gradient.addColorStop(0.5, '#0f172a');
  gradient.addColorStop(1, '#020617');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // 2. Outer Window Print Frames (Gold & Indigo Accents)
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 12;
  ctx.strokeRect(36, 36, canvas.width - 72, canvas.height - 72);

  ctx.strokeStyle = 'rgba(99, 102, 241, 0.4)';
  ctx.lineWidth = 3;
  ctx.strokeRect(52, 52, canvas.width - 104, canvas.height - 104);

  // 3. Top Header Banner Box
  ctx.fillStyle = '#1e1b4b';
  ctx.fillRect(52, 52, canvas.width - 104, 170);

  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 22px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('PUBLIC LEDGER • STOREFRONT VERIFICATION POSTER', canvas.width / 2, 100);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 36px sans-serif';
  ctx.fillText('OFFICIALLY VERIFIED SMME TRADER', canvas.width / 2, 155);

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('CRYPTOGRAPHIC TRUST SEAL • SOUTH AFRICA', canvas.width / 2, 190);

  // 4. Business Name & Identifier Section
  ctx.fillStyle = '#22c55e';
  ctx.font = '900 48px sans-serif';
  ctx.fillText((businessName || 'REGISTERED SMME').toUpperCase(), canvas.width / 2, 290);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 24px monospace';
  ctx.fillText(`CERTIFICATE ID: ${certificateNumber}`, canvas.width / 2, 335);

  // Trust Level Badge Pill
  const levelStr = (trustLevel || 'ELITE').toUpperCase();
  let badgeBg = '#10b981';
  if (levelStr.includes('ELITE')) badgeBg = '#a855f7';
  else if (levelStr.includes('TRUSTED')) badgeBg = '#f59e0b';

  const pillW = 460;
  const pillH = 56;
  const pillX = canvas.width / 2 - pillW / 2;
  const pillY = 365;

  ctx.fillStyle = badgeBg;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 28);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`🏆 ${levelStr} TRUST LEVEL CERTIFIED`, canvas.width / 2, pillY + 38);

  // 5. White QR Code Container Card
  const qrCardSize = 580;
  const qrCardX = canvas.width / 2 - qrCardSize / 2;
  const qrCardY = 460;

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(qrCardX, qrCardY, qrCardSize, qrCardSize, 32);
  ctx.fill();

  // Draw a real, scannable QR code (via the `qrcode` library) inside the white card --
  // this poster is meant to be printed and scanned by real customers in-store, so it
  // must encode the actual verification URL rather than a decorative pattern.
  const qrSize = 460;
  const qrX = canvas.width / 2 - qrSize / 2;
  const qrY = qrCardY + 40;

  const qrDataUrl = await QRCode.toDataURL(canonicalUrl, {
    width: qrSize,
    margin: 0,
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

  // 6. Scanning Instructions
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 32px sans-serif';
  ctx.fillText('SCAN WITH SMARTPHONE CAMERA', canvas.width / 2, 1100);

  // Used to unconditionally imply tax/CIPC compliance ("TO VERIFY TAX
  // CLEARANCE & CIPC STANDING") for every poster regardless of whether
  // either was actually verified.
  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 22px monospace';
  ctx.fillText(
    cipcVerified || sarsVerified ? 'TO VERIFY TAX CLEARANCE & CIPC STANDING' : 'TO VIEW REAL-TIME VERIFICATION STATUS',
    canvas.width / 2, 1140
  );

  ctx.fillStyle = '#38bdf8';
  ctx.font = '18px monospace';
  ctx.fillText(canonicalUrl, canvas.width / 2, 1180);

  // 7. Footer Compliance & Security Badges
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(52, 1220, canvas.width - 104, 300);

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1;
  ctx.strokeRect(52, 1220, canvas.width - 104, 300);

  // Used to print "✓ CIPC REGISTRATION • SARS TAX COMPLIANCE • LOCAL
  // AUDITED" unconditionally on every poster, for every business,
  // regardless of real status -- same fabrication pattern already fixed
  // in ComplianceTracker.tsx/EffortlessCompliance.tsx/BusinessQRCardGenerator.ts.
  // "LOCAL AUDITED" is dropped entirely: no real signal for it is passed
  // into this generator at all.
  const verifiedBadges = [
    cipcVerified ? 'CIPC REGISTRATION' : null,
    sarsVerified ? 'SARS TAX COMPLIANCE' : null,
  ].filter((b): b is string => !!b);

  ctx.fillStyle = '#10b981';
  ctx.font = 'bold 22px monospace';
  ctx.fillText(
    verifiedBadges.length > 0 ? `✓ ${verifiedBadges.join(' • ')}` : 'VERIFICATION STATUS: SEE LIVE LEDGER',
    canvas.width / 2, 1270
  );

  ctx.fillStyle = '#94a3b8';
  ctx.font = '20px sans-serif';
  ctx.fillText('This business is an authorized participant in the SMME411 Public Trust Network.', canvas.width / 2, 1315);
  ctx.fillText('Scan results deliver real-time cryptographic audit history and tax standing.', canvas.width / 2, 1345);

  ctx.fillStyle = '#64748b';
  ctx.font = '16px monospace';
  ctx.fillText(`Issued: ${issueDate || 'Not on record'}  •  Certificate: ${certificateNumber}`, canvas.width / 2, 1450);

  return canvas;
}

/**
 * Generates and downloads a high-resolution PDF Storefront Window Poster
 * containing the business name, compliance seals, and a scannable QR code.
 */
export async function generateAndDownloadStorefrontQrPosterPdf({
  businessName,
  certificateNumber,
  trustLevel = 'ELITE',
  verifyUrl,
  issueDate,
  cipcVerified,
  sarsVerified,
  onNotification
}: QrPosterParams) {
  try {
    const canvas = await drawStorefrontPosterToCanvas({ businessName, certificateNumber, trustLevel, verifyUrl, issueDate, cipcVerified, sarsVerified });
    if (!canvas) throw new Error('Could not render canvas');

    const safeName = (businessName || 'SMME').replace(/[^a-zA-Z0-9]/g, '_');
    const imgData = canvas.toDataURL('image/png');

    // Create A4 portrait PDF document
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    // Add full canvas image to A4 page (210mm x 297mm)
    doc.addImage(imgData, 'PNG', 0, 0, 210, 297);
    doc.save(`Storefront_QR_Poster_${safeName}_${certificateNumber}.pdf`);

    if (onNotification) {
      onNotification(`🎉 Storefront QR Window Poster (PDF) generated and downloaded for ${businessName}!`, 'success');
    }
  } catch (err) {
    console.error('Failed to generate Storefront QR Poster PDF:', err);
    if (onNotification) {
      onNotification('Failed to generate Storefront QR Poster PDF. Please try again.', 'alert');
    }
  }
}

/**
 * Generates and triggers download of a high-resolution Storefront Window Poster (PDF or PNG)
 */
export async function generateAndDownloadStorefrontQrPoster({
  businessName,
  certificateNumber,
  trustLevel = 'ELITE',
  verifyUrl,
  issueDate,
  format = 'pdf',
  cipcVerified,
  sarsVerified,
  onNotification
}: QrPosterParams) {
  if (format === 'pdf') {
    return generateAndDownloadStorefrontQrPosterPdf({
      businessName,
      certificateNumber,
      trustLevel,
      verifyUrl,
      issueDate,
      cipcVerified,
      sarsVerified,
      onNotification
    });
  }

  try {
    const canvas = await drawStorefrontPosterToCanvas({ businessName, certificateNumber, trustLevel, verifyUrl, issueDate, cipcVerified, sarsVerified });
    if (!canvas) throw new Error('Could not render canvas');

    const dataUrl = canvas.toDataURL('image/png');
    const downloadLink = document.createElement('a');
    const safeName = (businessName || 'SMME').replace(/[^a-zA-Z0-9]/g, '_');
    downloadLink.download = `Storefront_QR_Poster_${safeName}_${certificateNumber}.png`;
    downloadLink.href = dataUrl;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);

    if (onNotification) {
      onNotification(`🎉 Storefront QR Window Poster (PNG) generated and downloaded for ${businessName}!`, 'success');
    }
  } catch (err) {
    console.error('Failed to generate Storefront QR Poster PNG:', err);
    if (onNotification) {
      onNotification('Failed to generate Storefront QR Poster. Please try again.', 'alert');
    }
  }
}

