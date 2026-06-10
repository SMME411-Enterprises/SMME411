import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';

export interface CertificateData {
  businessName: string;
  level: string;
  issueDate: Date;
  expiryDate: Date;
  verificationId: string;
  trustScore: number;
  verificationHash: string;
  location: string;
}

export class CertificatePDFGenerator {
  
  async generateCertificate(data: CertificateData): Promise<Uint8Array> {
    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4'
    });
    
    // Add border
    doc.setDrawColor(200, 200, 200);
    doc.rect(10, 10, 277, 190);
    
    // Add inner border
    doc.setDrawColor(100, 100, 100);
    doc.rect(14, 14, 269, 182);
    
    // Add seal/stamp
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text('SMME411', 20, 25);
    
    // Title
    doc.setFontSize(28);
    doc.setTextColor(5, 150, 105);
    doc.setFont('helvetica', 'bold');
    doc.text(`${data.level} BUSINESS CERTIFICATE`, 148, 50, { align: 'center' });
    
    // Presented to
    doc.setFontSize(14);
    doc.setTextColor(100, 100, 100);
    doc.setFont('helvetica', 'normal');
    doc.text('This certificate is presented to', 148, 75, { align: 'center' });
    
    // Business name
    doc.setFontSize(24);
    doc.setTextColor(0, 0, 0);
    doc.setFont('helvetica', 'bold');
    doc.text(data.businessName, 148, 95, { align: 'center' });
    
    // Recognition text
    doc.setFontSize(11);
    doc.setTextColor(80, 80, 80);
    doc.setFont('helvetica', 'normal');
    doc.text(
      `In recognition of achieving ${data.level} status on the SMME411 platform,`,
      148, 115,
      { align: 'center' }
    );
    doc.text(
      `demonstrating commitment to business formalization, compliance, and growth.`,
      148, 125,
      { align: 'center' }
    );
    
    // Trust Score
    doc.setFontSize(11);
    doc.setTextColor(5, 150, 105);
    doc.setFont('helvetica', 'bold');
    doc.text(`Trust Score: ${data.trustScore}`, 148, 145, { align: 'center' });
    
    // Details grid
    doc.setFontSize(10);
    doc.setTextColor(80, 80, 80);
    doc.setFont('helvetica', 'normal');
    
    const leftX = 50;
    const rightX = 200;
    let y = 160;
    
    doc.text(`Issue Date: ${data.issueDate.toLocaleDateString()}`, leftX, y);
    doc.text(`Verification ID: ${data.verificationId}`, rightX, y);
    y += 10;
    doc.text(`Expiry Date: ${data.expiryDate.toLocaleDateString()}`, leftX, y);
    doc.text(`Location: ${data.location}`, rightX, y);
    
    // Generate QR code
    const qrCodeDataURL = await QRCode.toDataURL(data.verificationHash, {
      width: 80,
      margin: 1,
      color: {
        dark: '#059669',
        light: '#FFFFFF'
      }
    });
    
    // Add QR code
    doc.addImage(qrCodeDataURL, 'PNG', 190, 155, 35, 35);
    
    // Signature line
    doc.setDrawColor(100, 100, 100);
    doc.line(50, 195, 100, 195);
    doc.setFontSize(9);
    doc.text('Thokozani Nkwanyana', 50, 200);
    doc.text('Founder, SMME411', 50, 204);
    
    // Footer
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text('Verify this certificate at: https://smme411.biz/verify', 148, 195, { align: 'center' });
    doc.text(`Verification hash: ${data.verificationHash}`, 148, 200, { align: 'center' });
    
    return new Uint8Array(doc.output('arraybuffer'));
  }
}
