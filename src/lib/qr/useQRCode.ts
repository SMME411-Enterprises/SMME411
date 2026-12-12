import { useState, useEffect } from 'react';
import { generateQRCodeDataUrl, QRCodeGenOptions, getBusinessProfileUrl } from './qrUtility';

interface UseQRCodeResult {
  qrDataUrl: string | null;
  loading: boolean;
  error: Error | null;
  profileUrl: string;
  refresh: () => Promise<void>;
}

export function useQRCode(
  targetUrlOrBusinessId?: string,
  options?: QRCodeGenOptions
): UseQRCodeResult {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  const finalUrl = targetUrlOrBusinessId && (targetUrlOrBusinessId.startsWith('http://') || targetUrlOrBusinessId.startsWith('https://'))
    ? targetUrlOrBusinessId
    : getBusinessProfileUrl(targetUrlOrBusinessId);

  const fetchQRCode = async () => {
    try {
      setLoading(true);
      setError(null);
      const url = await generateQRCodeDataUrl(finalUrl, options);
      setQrDataUrl(url);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('QR generation error'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    generateQRCodeDataUrl(finalUrl, options)
      .then(url => {
        if (active) {
          setQrDataUrl(url);
          setLoading(false);
        }
      })
      .catch(err => {
        if (active) {
          setError(err instanceof Error ? err : new Error('QR generation error'));
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [finalUrl, options?.width, options?.darkColor, options?.lightColor, options?.margin]);

  return {
    qrDataUrl,
    loading,
    error,
    profileUrl: finalUrl,
    refresh: fetchQRCode
  };
}
