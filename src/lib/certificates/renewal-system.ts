import { supabase } from '../db/supabase';

export class CertificateRenewalSystem {
  private supabase: any;

  constructor() {
    this.supabase = supabase;
  }

  async checkExpiringCertificates(): Promise<void> {
    try {
      const { data: expiring } = await this.supabase
        .rpc('check_expiring_certificates');

      for (const cert of expiring || []) {
        // Send reminder based on days until expiry
        if (cert.days_until_expiry <= 30 && cert.days_until_expiry > 14) {
          await this.sendRenewalReminder(cert.certificate_id, '30_day');
        } else if (cert.days_until_expiry <= 14 && cert.days_until_expiry > 7) {
          await this.sendRenewalReminder(cert.certificate_id, '14_day');
        } else if (cert.days_until_expiry <= 7) {
          await this.sendRenewalReminder(cert.certificate_id, '7_day');
        }

        // Mark reminder as sent
        await this.markReminderSent(cert.certificate_id);
      }
    } catch (e) {
      console.error('Failed to check expiring certificates:', e);
    }
  }

  private async sendRenewalReminder(certificateId: string, type: string): Promise<void> {
    try {
      // Get certificate and business details
      const { data: certificate } = await this.supabase
        .from('certificates')
        .select('*, businesses(email, business_name)')
        .eq('id', certificateId)
        .single();

      if (!certificate) return;

      console.info(`[RENEWAL SYSTEM] Sent ${type} reminder for ${certificate.businesses?.business_name || 'Business'} (${certificate.level} Certificate) to ${certificate.businesses?.email || 'email'}.`);
    } catch (e) {
      console.warn('Could not send renewal reminder:', e);
    }
  }

  private async markReminderSent(certificateId: string): Promise<void> {
    try {
      await this.supabase
        .from('certificates')
        .update({
          renewal_reminder_sent: true,
          last_renewal_reminder_at: new Date().toISOString(),
        })
        .eq('id', certificateId);
    } catch (e) {
      console.warn('Could not mark reminder as sent:', e);
    }
  }

  async renewCertificate(certificateId: string, paymentData: any): Promise<{ success: boolean; message: string }> {
    try {
      // Create renewal record
      await this.supabase
        .from('certificate_renewals')
        .insert({
          certificate_id: certificateId,
          renewed_at: new Date().toISOString(),
          status: 'completed',
          fee_amount: 0.00,
          ...paymentData
        });
        
      return { success: true, message: 'Certificate renewed successfully' };
    } catch (e: any) {
      console.error('Failed to renew certificate:', e);
      return { success: false, message: e.message || 'Failed to renew certificate' };
    }
  }
}
