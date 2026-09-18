// src/lib/ai/quiet-ai-engine.ts
import { QUIET_AI } from './quiet-ai';
import { logInfo } from '../logger';

export interface BriefingItem {
  id: string;
  userId: string;
  message: string;
  type: string;
  timestamp: string;
}

export class QuietAIEngine {
  private lastNotification: Date | null = null;
  private interruptionsToday: number = 0;
  private queuedBriefings: BriefingItem[] = [];

  async shouldInterrupt(userId: string, type: string): Promise<boolean> {
    // Check quiet times
    if (this.isQuietTime()) return false;
    
    // Check max interruptions
    if (this.interruptionsToday >= 3) return false;
    
    // Check if notification is actually urgent
    if (!this.isUrgent(type)) return false;
    
    // Check cooldown
    if (this.lastNotification && Date.now() - this.lastNotification.getTime() < 300000) {
      return false;
    }
    
    return true;
  }

  async deliverMessage(userId: string, message: string, type: string): Promise<void> {
    if (await this.shouldInterrupt(userId, type)) {
      // Send notification
      await this.sendNotification(userId, message);
      this.lastNotification = new Date();
      this.interruptionsToday++;
    } else {
      // Add to summary for next briefing
      await this.addToBriefing(userId, message);
    }
  }

  private isQuietTime(): boolean {
    const hour = new Date().getHours();
    const minute = new Date().getMinutes();
    const time = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
    return QUIET_AI.quietTimes.daily.includes(time);
  }

  private isUrgent(type: string): boolean {
    const urgentTypes = ['compliance_expiry', 'security_issue', 'funding_approval'];
    return urgentTypes.includes(type);
  }

  private async sendNotification(userId: string, message: string): Promise<void> {
    logInfo('QuietAI sent priority notification', { userId, message });
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification('SMME411 Advisor Alert', { body: message });
      } catch (e) {
        console.warn('QuietAI notification error:', e);
      }
    }
  }

  private async addToBriefing(userId: string, message: string): Promise<void> {
    this.queuedBriefings.push({
      id: `brief-${Date.now()}-${Math.random()}`,
      userId,
      message,
      type: 'briefing',
      timestamp: new Date().toISOString()
    });
    logInfo('QuietAI queued non-intrusive briefing item', { userId, message });
  }

  public getBriefings(userId: string): BriefingItem[] {
    return this.queuedBriefings.filter(b => b.userId === userId);
  }

  public clearBriefings(userId: string): void {
    this.queuedBriefings = this.queuedBriefings.filter(b => b.userId !== userId);
  }
}

export const quietAIEngine = new QuietAIEngine();
