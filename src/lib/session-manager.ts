// src/lib/session-manager.ts
import { supabase } from './db/supabase';

export class SessionManager {
  private readonly SESSION_DURATION = 7 * 24 * 60 * 60 * 1000; // 7 days
  private readonly INACTIVITY_TIMEOUT = 30 * 60 * 1000; // 30 minutes
  
  async validateSession(sessionToken: string): Promise<boolean> {
    try {
      const session = await supabase
        .from('sessions')
        .select('*')
        .eq('token', sessionToken)
        .single();
      
      if (!session.data) return false;
      
      // Check expiration
      if (new Date(session.data.expires_at) < new Date()) {
        await this.revokeSession(sessionToken);
        return false;
      }
      
      // Check inactivity
      const lastActivity = new Date(session.data.last_activity);
      const inactiveTime = Date.now() - lastActivity.getTime();
      if (inactiveTime > this.INACTIVITY_TIMEOUT) {
        await this.revokeSession(sessionToken);
        return false;
      }
      
      // Update last activity
      await supabase
        .from('sessions')
        .update({ last_activity: new Date() })
        .eq('token', sessionToken);
      
      return true;
    } catch (e) {
      console.error('[SessionManager] Error validating session:', e);
      return false;
    }
  }
  
  async revokeSession(sessionToken: string): Promise<void> {
    try {
      await supabase
        .from('sessions')
        .update({ revoked: true, revoked_at: new Date() })
        .eq('token', sessionToken);
    } catch (e) {
      console.error('[SessionManager] Error revoking session:', e);
    }
  }
  
  async revokeAllUserSessions(userId: string): Promise<void> {
    try {
      await supabase
        .from('sessions')
        .update({ revoked: true, revoked_at: new Date() })
        .eq('user_id', userId);
    } catch (e) {
      console.error('[SessionManager] Error revoking all user sessions:', e);
    }
  }
}
