// src/lib/certificates/pdfQrHelper.ts
//
// Shared helper for embedding a real, scannable QR code (via the `qrcode`
// library, same as StorefrontQrPosterGenerator.ts/BusinessQRCardGenerator.ts
// and src/components/verification/CertificateVerificationPage.tsx's print view) into a jsPDF
// document -- the three plain jsPDF report generators
// (ComplianceAuditReportGenerator.ts's two reports and
// MilestoneReportGenerator.ts, plus IntegratedCertificate.tsx's
// handleSaveAsPDF) only ever printed the verification hash/URL as text, so
// a recipient had to manually retype it to check it rather than scanning.
import type { jsPDF } from 'jspdf';
import QRCode from 'qrcode';

/**
 * Generates a QR code encoding `verifyUrl` and draws it onto `doc` at the
 * given position/size (all in the document's own units, e.g. mm for an
 * a4-format doc). Fails silently (logs a warning, adds nothing) rather
 * than blocking the rest of the PDF from generating if QR encoding fails
 * for any reason.
 */
export async function addVerificationQrToPdf(
  doc: jsPDF,
  verifyUrl: string,
  x: number,
  y: number,
  size: number
): Promise<void> {
  try {
    const dataUrl = await QRCode.toDataURL(verifyUrl, {
      width: 256,
      margin: 0,
      errorCorrectionLevel: 'M',
      color: { dark: '#0f172a', light: '#ffffff' }
    });
    doc.addImage(dataUrl, 'PNG', x, y, size, size);
  } catch (err) {
    console.warn('Could not embed verification QR code in PDF:', err);
  }
}
