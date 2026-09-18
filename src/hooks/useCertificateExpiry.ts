import { useMemo } from 'react';

export interface CertificateExpiryResult {
  daysRemaining: number;
  isExpiringSoon: boolean; // True if <= 30 days
  isExpiringIn30Days: boolean; // True if <= 30 days
  isUrgent: boolean; // True if <= 7 days
  isExpired: boolean; // True if <= 0 days
  showAlertBanner: boolean; // True if <= 30 days
  bannerSeverity: 'expired' | 'urgent' | 'warning' | 'normal';
  expiryDateFormatted: string;
  formattedDaysText: string;
}

/**
 * Hook that calculates the days remaining until certificate expiry
 * and determines if a persistent UI alert banner should be triggered (30 days before expiry).
 */
export function useCertificateExpiry(expiryDateInput: string | Date | undefined | null): CertificateExpiryResult {
  return useMemo(() => {
    if (!expiryDateInput) {
      return {
        daysRemaining: 365,
        isExpiringSoon: false,
        isExpiringIn30Days: false,
        isUrgent: false,
        isExpired: false,
        showAlertBanner: false,
        bannerSeverity: 'normal',
        expiryDateFormatted: 'N/A',
        formattedDaysText: '365 days',
      };
    }

    const expiryDate = new Date(expiryDateInput);
    const now = new Date();

    // Zero out time components for precise calendar day difference calculation
    const startOfDayNow = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfDayExpiry = new Date(expiryDate.getFullYear(), expiryDate.getMonth(), expiryDate.getDate());

    const diffTime = startOfDayExpiry.getTime() - startOfDayNow.getTime();
    const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    const isExpired = daysRemaining <= 0;
    const isUrgent = daysRemaining <= 7 && !isExpired;
    const isExpiringIn30Days = daysRemaining <= 30 && !isExpired;
    const isExpiringSoon = daysRemaining <= 30;
    
    // Alert banner triggers 30 days before expiry date across all certificate levels
    const showAlertBanner = daysRemaining <= 30;

    let bannerSeverity: 'expired' | 'urgent' | 'warning' | 'normal' = 'normal';
    if (isExpired) {
      bannerSeverity = 'expired';
    } else if (isUrgent) {
      bannerSeverity = 'urgent';
    } else if (isExpiringSoon) {
      bannerSeverity = 'warning';
    }

    const expiryDateFormatted = isNaN(expiryDate.getTime())
      ? 'Invalid Date'
      : expiryDate.toLocaleDateString('en-ZA', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        });

    let formattedDaysText = '';
    if (isExpired) {
      formattedDaysText = `Expired ${Math.abs(daysRemaining)} ${Math.abs(daysRemaining) === 1 ? 'day' : 'days'} ago`;
    } else if (daysRemaining === 0) {
      formattedDaysText = 'Expires today';
    } else {
      formattedDaysText = `${daysRemaining} ${daysRemaining === 1 ? 'day' : 'days'} remaining`;
    }

    return {
      daysRemaining,
      isExpiringSoon,
      isExpiringIn30Days,
      isUrgent,
      isExpired,
      showAlertBanner,
      bannerSeverity,
      expiryDateFormatted,
      formattedDaysText,
    };
  }, [expiryDateInput]);
}

export default useCertificateExpiry;
