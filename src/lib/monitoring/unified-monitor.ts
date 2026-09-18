export class UnifiedMonitor {
  private static instance: UnifiedMonitor;
  private metrics: Map<string, number[]> = new Map();

  static getInstance(): UnifiedMonitor {
    if (!this.instance) {
      this.instance = new UnifiedMonitor();
    }
    return this.instance;
  }

  // Track API metrics
  trackAPI(endpoint: string, duration: number, statusCode: number): void {
    this.trackMetric(`api_${endpoint}_duration`, duration);
    this.trackMetric(`api_${endpoint}_status`, statusCode);
    
    if (statusCode >= 500) {
      this.triggerAlert('API Error', `Endpoint ${endpoint} returned ${statusCode}`);
    }
  }

  // Track queue metrics
  trackQueue(queueName: string, size: number): void {
    this.trackMetric(`queue_${queueName}_size`, size);
    
    if (size > 1000) {
      this.triggerAlert('Queue Backlog', `Queue ${queueName} has ${size} items`);
    }
  }

  // Track webhook metrics
  trackWebhook(webhookId: string, success: boolean, latency: number): void {
    this.trackMetric(`webhook_${webhookId}_latency`, latency);
    
    if (!success) {
      this.triggerAlert('Webhook Failed', `Webhook ${webhookId} failed`);
    }
  }

  // Track payment metrics
  trackPayment(paymentId: string, amount: number, status: string): void {
    this.trackMetric(`payment_${status}_count`, 1);
    this.trackMetric('payment_total_amount', amount);
    
    if (status === 'failed') {
      this.triggerAlert('Payment Failed', `Payment ${paymentId} failed`);
    }
  }

  // Track WhatsApp metrics
  trackWhatsApp(messageId: string, status: string, latency: number): void {
    this.trackMetric(`whatsapp_${status}_count`, 1);
    this.trackMetric('whatsapp_latency', latency);
  }

  private trackMetric(name: string, value: number): void {
    if (!this.metrics.has(name)) {
      this.metrics.set(name, []);
    }
    const values = this.metrics.get(name)!;
    values.push(value);
    if (values.length > 100) {
      values.shift();
    }
  }

  private triggerAlert(title: string, message: string): void {
    console.error(`🚨 ALERT: ${title} - ${message}`);
  }
}
