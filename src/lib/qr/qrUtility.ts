import QRCode from 'qrcode';

export interface QRCodeGenOptions {
  width?: number;
  margin?: number;
  darkColor?: string;
  lightColor?: string;
}

/**
 * Returns the active canonical URL for a business profile.
 * Defaults to current browser window location when active, with clean fallback.
 */
export function getBusinessProfileUrl(businessId?: string): string {
  if (typeof window !== 'undefined' && window.location) {
    // If already on a business page, use current URL or build canonical
    if (businessId) {
      return `${window.location.origin}/business/${businessId}`;
    }
    return window.location.href;
  }
  return `https://smme411.biz/business/${businessId || 'default'}`;
}

/**
 * Generates a high-quality QR code data URL asynchronously.
 */
export async function generateQRCodeDataUrl(
  url: string,
  options?: QRCodeGenOptions
): Promise<string> {
  const {
    width = 300,
    margin = 1,
    darkColor = '#020617', // slate-950
    lightColor = '#ffffff'
  } = options || {};

  try {
    return await QRCode.toDataURL(url, {
      width,
      margin,
      color: {
        dark: darkColor,
        light: lightColor
      },
      errorCorrectionLevel: 'M'
    });
  } catch (error) {
    console.error('Failed to generate QR Code:', error);
    throw error;
  }
}

/**
 * Downloads a QR Code directly as a PNG image file
 */
export async function downloadQRCodePNG(
  url: string,
  filename: string = 'business-qr-code.png',
  options?: QRCodeGenOptions
): Promise<void> {
  const dataUrl = await generateQRCodeDataUrl(url, { width: 600, margin: 2, ...options });
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename.endsWith('.png') ? filename : `${filename}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export * from './haptic';
