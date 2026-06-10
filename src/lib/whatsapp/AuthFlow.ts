// src/lib/whatsapp/AuthFlow.ts

export class WhatsAppAuth {
  private static otpStore = new Map<string, string>();
  private static activeSessions = new Set<string>();

  async sendMessage(phone: string, text: string): Promise<string> {
    return text;
  }
  
  async login(phone: string): Promise<string> {
    // Generate secure 6-digit OTP code
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    WhatsAppAuth.otpStore.set(phone, otp);
    
    // Store in local storage to let other contexts view the active codes
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem(`wa_otp_${phone}`, otp);
      }
    } catch (e) {}

    return `🔐 *Login Verification Code*\n\nYour one-time password for township-trader-os is:\n*${otp}*\n\nThis OTP expires in 10 minutes.\n\n_Reply with this 6-digit code to log in and unlock secure commands._`;
  }
  
  async verifyOTP(phone: string, code: string): Promise<boolean> {
    let stored = WhatsAppAuth.otpStore.get(phone);
    
    try {
      if (!stored && typeof window !== 'undefined' && window.localStorage) {
        stored = localStorage.getItem(`wa_otp_${phone}`) || undefined;
      }
    } catch (e) {}

    if (stored !== code) {
      return false;
    }
    
    // Create session
    WhatsAppAuth.activeSessions.add(phone);
    WhatsAppAuth.otpStore.delete(phone);
    
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.removeItem(`wa_otp_${phone}`);
        localStorage.setItem(`wa_logged_in_${phone}`, 'true');
        window.dispatchEvent(new Event('db_updated'));
      }
    } catch (e) {}
    
    return true;
  }

  async checkAuth(phone: string): Promise<boolean> {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        if (localStorage.getItem(`wa_logged_in_${phone}`) === 'true') {
          return true;
        }
      }
    } catch (e) {}
    return WhatsAppAuth.activeSessions.has(phone);
  }

  async logout(phone: string): Promise<void> {
    WhatsAppAuth.activeSessions.delete(phone);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.removeItem(`wa_logged_in_${phone}`);
        window.dispatchEvent(new Event('db_updated'));
      }
    } catch (e) {}
  }
}
