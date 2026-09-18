// src/lib/email/email-queue.ts

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text?: string;
  from?: string;
}

export interface QueueItem extends EmailMessage {
  attempts: number;
  addedAt: Date;
  id?: string;
}

export class EmailQueue {
  private queue: QueueItem[] = [];
  private dailyCount: number = 0;
  private hourlyCount: number = 0;
  private lastDailyReset: Date = new Date();
  private lastHourlyReset: Date = new Date();

  // Pro Plus limits: 500/day, 100/hour
  private readonly DAILY_LIMIT = 480;  // Safety buffer
  private readonly HOURLY_LIMIT = 90;  // Safety buffer

  async enqueue(email: EmailMessage): Promise<void> {
    if (!this.canSend()) {
      // Queue for later
      this.queue.push({
        ...email,
        attempts: 0,
        addedAt: new Date()
      });
      return;
    }

    await this.sendImmediately(email);
  }

  private canSend(): boolean {
    this.resetCounters();
    return this.dailyCount < this.DAILY_LIMIT && 
           this.hourlyCount < this.HOURLY_LIMIT;
  }

  private async sendImmediately(email: EmailMessage): Promise<void> {
    try {
      const response = await fetch('/api/email/enqueue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: email.to,
          subject: email.subject,
          templateName: 'customHtml',
          html: email.html,
          from: email.from || 'SMME411 <noreply@smme411.biz>'
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error ${response.status}`);
      }

      this.dailyCount++;
      this.hourlyCount++;
      console.log(`✅ Email sent: ${email.subject} (${this.dailyCount}/${this.DAILY_LIMIT})`);
    } catch (error) {
      // Queue for retry
      this.queue.push({ ...email, attempts: 1, addedAt: new Date() });
    }
  }

  private resetCounters(): void {
    const now = new Date();
    
    // Reset daily
    if (now.getDate() !== this.lastDailyReset.getDate()) {
      this.dailyCount = 0;
      this.lastDailyReset = now;
    }
    
    // Reset hourly
    if (now.getHours() !== this.lastHourlyReset.getHours()) {
      this.hourlyCount = 0;
      this.lastHourlyReset = now;
    }
  }

  public getStats() {
    this.resetCounters();
    return {
      queueLength: this.queue.length,
      dailyCount: this.dailyCount,
      hourlyCount: this.hourlyCount,
      dailyLimit: this.DAILY_LIMIT,
      hourlyLimit: this.HOURLY_LIMIT
    };
  }
}

export const emailQueueManager = new EmailQueue();
