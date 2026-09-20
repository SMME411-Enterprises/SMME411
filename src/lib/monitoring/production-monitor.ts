import { createSupabaseClient } from '../supabase/safeCreateClient';

export interface SystemHealth {
  status: 'healthy' | 'degraded' | 'down';
  timestamp: Date;
  components: {
    database: { status: 'healthy' | 'degraded' | 'down'; latency: number };
    api: { status: 'healthy' | 'degraded' | 'down'; latency: number };
    whatsapp: { status: 'healthy' | 'degraded' | 'down'; latency: number };
    ai: { status: 'healthy' | 'degraded' | 'down'; latency: number };
    payments: { status: 'healthy' | 'degraded' | 'down'; latency: number };
  };
  metrics: {
    requestCount: number;
    errorRate: number;
    avgResponseTime: number;
    uptime: number;
  };
}

export class ProductionMonitor {
  private supabase: any;
  private static instance: ProductionMonitor;
  private metrics: Map<string, number[]> = new Map();
  private healthStatus: SystemHealth | null = null;

  private constructor() {
    const supabaseUrl = process.env.SUPABASE_URL || 'https://placeholder.supabase.co';
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.placeholder';
    this.supabase = createSupabaseClient(supabaseUrl, supabaseKey);
  }

  static getInstance(): ProductionMonitor {
    if (!ProductionMonitor.instance) {
      ProductionMonitor.instance = new ProductionMonitor();
    }
    return ProductionMonitor.instance;
  }

  async checkHealth(): Promise<SystemHealth> {
    const startTime = Date.now();
    const checks = await Promise.allSettled([
      this.checkDatabase(),
      this.checkApi(),
      this.checkWhatsApp(),
      this.checkAI(),
      this.checkPayments()
    ]);

    const components = {
      database: this.parseCheckResult(checks[0]),
      api: this.parseCheckResult(checks[1]),
      whatsapp: this.parseCheckResult(checks[2]),
      ai: this.parseCheckResult(checks[3]),
      payments: this.parseCheckResult(checks[4])
    };

    const status = this.determineOverallStatus(components);

    this.healthStatus = {
      status,
      timestamp: new Date(),
      components,
      metrics: {
        requestCount: this.getMetric('requestCount'),
        errorRate: this.getMetric('errorRate'),
        avgResponseTime: this.getMetric('avgResponseTime'),
        uptime: process.uptime()
      }
    };

    // Log health check to database (silently fail if table doesn't exist)
    try {
      await this.logHealthCheck(this.healthStatus);
    } catch (e: any) {
      console.log('Could not log health check to table, continuing:', e?.message || e);
    }

    // Alert if degraded
    if (status === 'degraded' || status === 'down') {
      try {
        await this.sendAlert(this.healthStatus);
      } catch (e: any) {
        console.log('Alert failed:', e?.message || e);
      }
    }

    return this.healthStatus;
  }

  private async checkDatabase(): Promise<any> {
    const start = Date.now();
    try {
      const { error } = await this.supabase
        .from('businesses')
        .select('id')
        .limit(1);
      
      return { status: error ? 'degraded' : 'healthy', latency: Date.now() - start };
    } catch (error) {
      return { status: 'down', latency: Date.now() - start };
    }
  }

  private async checkApi(): Promise<any> {
    const start = Date.now();
    try {
      const baseUrl = process.env.PUBLIC_URL || `http://localhost:${process.env.PORT || 3000}`;
      const response = await fetch(`${baseUrl}/api/health`);
      return { 
        status: response.ok ? 'healthy' : 'degraded', 
        latency: Date.now() - start 
      };
    } catch (error) {
      return { status: 'down', latency: Date.now() - start };
    }
  }

  private async checkWhatsApp(): Promise<any> {
    const start = Date.now();
    try {
      const baseUrl = process.env.PUBLIC_URL || `http://localhost:${process.env.PORT || 3000}`;
      const response = await fetch(`${baseUrl}/api/whatsapp/health`);
      return { 
        status: response.ok ? 'healthy' : 'degraded', 
        latency: Date.now() - start 
      };
    } catch (error) {
      return { status: 'down', latency: Date.now() - start };
    }
  }

  private async checkAI(): Promise<any> {
    const start = Date.now();
    try {
      const baseUrl = process.env.PUBLIC_URL || `http://localhost:${process.env.PORT || 3000}`;
      const response = await fetch(`${baseUrl}/api/chat/health`);
      return { 
        status: response.ok ? 'healthy' : 'degraded', 
        latency: Date.now() - start 
      };
    } catch (error) {
      return { status: 'down', latency: Date.now() - start };
    }
  }

  private async checkPayments(): Promise<any> {
    const start = Date.now();
    try {
      const baseUrl = process.env.PUBLIC_URL || `http://localhost:${process.env.PORT || 3000}`;
      const response = await fetch(`${baseUrl}/api/payments/health`);
      return { 
        status: response.ok ? 'healthy' : 'degraded', 
        latency: Date.now() - start 
      };
    } catch (error) {
      return { status: 'down', latency: Date.now() - start };
    }
  }

  private parseCheckResult(result: PromiseSettledResult<any>): any {
    if (result.status === 'fulfilled') {
      return result.value;
    }
    return { status: 'down', latency: 0 };
  }

  private determineOverallStatus(components: any): SystemHealth['status'] {
    const statuses = Object.values(components).map((c: any) => c.status);
    if (statuses.every(s => s === 'healthy')) return 'healthy';
    if (statuses.some(s => s === 'down')) return 'down';
    return 'degraded';
  }

  private async logHealthCheck(health: SystemHealth): Promise<void> {
    await this.supabase
      .from('system_health_logs')
      .insert({
        status: health.status,
        components: health.components,
        metrics: health.metrics,
        timestamp: health.timestamp
      });
  }

  private async sendAlert(health: SystemHealth): Promise<void> {
    // 1. Output high-visibility structured terminal alert for DevOps visibility
    const failingComponents = Object.entries(health.components)
      .filter(([_, comp]: [any, any]) => comp.status !== 'healthy')
      .map(([name, comp]: [any, any]) => ` - ${name.toUpperCase()}: ${comp.status} (${comp.latency}ms)`)
      .join('\n');

    console.error(`
============================================================
🚨 PRODUCTION ALERT: SYSTEM DEGRADED/DOWN
============================================================
Timestamp:  ${health.timestamp.toISOString()}
Overall:    ${health.status.toUpperCase()}
Failing Components:
${failingComponents || 'None (General Metrics Threshold Breach)'}
============================================================
`);

    // 2. Register in active systems alert channel
    const activeAlerts = (global as any).activeSystemAlerts || [];
    activeAlerts.push({
      status: health.status,
      timestamp: health.timestamp,
      failing: Object.entries(health.components)
        .filter(([_, value]: [any, any]) => value.status !== 'healthy')
        .map(([key]) => key)
    });
    (global as any).activeSystemAlerts = activeAlerts.slice(-50); // Keep last 50 incidents

    // 3. Dispatch to Slack Webhook integration if configured
    const slackUrl = process.env.SLACK_WEBHOOK_URL;
    if (slackUrl) {
      try {
        await fetch(slackUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: `🚨 SMME411 Health Alert: ${health.status.toUpperCase()}`,
            attachments: [{
              color: health.status === 'down' ? 'danger' : 'warning',
              fields: Object.entries(health.components).map(([key, value]: [string, any]) => ({
                title: key,
                value: value.status,
                short: true
              }))
            }]
          })
        });
      } catch (slackError: any) {
        console.error('❌ Failed to send Slack alert:', slackError.message);
      }
    }

    // 4. Dispatch to WhatsApp Business API if configured
    const whatsappToken = process.env.WHATSAPP_TOKEN;
    const whatsappPhoneId = process.env.WHATSAPP_PHONE_ID;
    const alertRecipient = process.env.DEVOPS_PHONE_NUMBER || process.env.ALERT_PHONE_NUMBER || '27821234567';

    if (whatsappToken && whatsappPhoneId && alertRecipient) {
      try {
        const failingCompNames = Object.entries(health.components)
          .filter(([_, comp]: [any, any]) => comp.status !== 'healthy')
          .map(([name]) => name.toUpperCase())
          .join(', ');

        const messageText = `🚨 *SMME411 PRODUCTION ALERT* 🚨\n\n` +
          `*Status:* ${health.status.toUpperCase()}\n` +
          `*Timestamp:* ${health.timestamp.toISOString()}\n` +
          `*Degraded/Down Components:* ${failingCompNames || 'None'}\n\n` +
          `Please check the DevOps dashboard immediately.`;

        await fetch(`https://graph.facebook.com/v17.0/${whatsappPhoneId}/messages`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${whatsappToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: alertRecipient,
            type: 'text',
            text: { body: messageText }
          })
        });
        console.log('✅ WhatsApp alert sent successfully to', alertRecipient);
      } catch (waError: any) {
        console.error('❌ Failed to send WhatsApp alert:', waError.message);
      }
    }
  }

  private getMetric(name: string): number {
    const values = this.metrics.get(name) || [];
    if (values.length === 0) return 0;
    return values.reduce((a, b) => a + b, 0) / values.length;
  }

  trackMetric(name: string, value: number): void {
    if (!this.metrics.has(name)) {
      this.metrics.set(name, []);
    }
    const values = this.metrics.get(name)!;
    values.push(value);
    if (values.length > 100) {
      values.shift();
    }
  }
}

// Monitoring middleware helper for Express
export function monitorMiddleware(req: any, res: any, next: any) {
  const start = Date.now();
  const monitor = ProductionMonitor.getInstance();

  res.on('finish', () => {
    const duration = Date.now() - start;
    monitor.trackMetric('avgResponseTime', duration);
    monitor.trackMetric('requestCount', 1);
    
    if (res.statusCode >= 500) {
      monitor.trackMetric('errorRate', 1);
    } else {
      monitor.trackMetric('errorRate', 0);
    }
  });

  next();
}
