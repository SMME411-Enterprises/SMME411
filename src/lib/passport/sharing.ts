import QRCode from 'qrcode';

export class PassportSharing {
  // Generate shareable link
  static generateShareLink(passportId: string): string {
    return `https://smme411.biz/passport/${passportId}`;
  }
  
  // Generate QR code
  static async generateQRCode(passportId: string): Promise<string> {
    const url = this.generateShareLink(passportId);
    return QRCode.toDataURL(url, { width: 200 });
  }
  
  // Share via WhatsApp
  static async shareViaWhatsApp(passportId: string): Promise<void> {
    const url = this.generateShareLink(passportId);
    const message = `View my SMME411 Business Passport: ${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank');
  }
  
  // Share via LinkedIn
  static async shareViaLinkedIn(passportId: string): Promise<void> {
    const url = this.generateShareLink(passportId);
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`, '_blank');
  }
}
