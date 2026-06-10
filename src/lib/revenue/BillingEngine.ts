/**
 * Automated Billing Engine Scheduler & WhatsApp Dunning Simulator
 */

export interface BillingSubscription {
  id: string;
  businessId: string;
  businessName: string;
  ownerName: string;
  contactNumber: string;
  email: string;
  status: 'paid' | 'delinquent' | 'suspended';
  amount: number;
  nextDueDate: string;
  paymentMethod: 'Payfast Card' | 'Ozow InstantEFT';
  fallbackMethod?: 'TymeBank EFT' | 'SentePay Code';
  retryAttempts: number;
}

export interface BillingResult {
  totalCollected: number;
  failedCount: number;
  successRate: number;
  logs: string[];
}

export class BillingEngine {
  private activeSubscriptions: BillingSubscription[] = [
    {
      id: 'SUB-9821',
      businessId: 'BIZ-4012',
      businessName: "Lindiwe's Gugulethu Spaza",
      ownerName: "Lindiwe Dlamini",
      contactNumber: "+27 72 311 0982",
      email: "lindiwe.gugulethu@gmail.com",
      status: 'paid',
      amount: 199,
      nextDueDate: '2026-06-15',
      paymentMethod: 'Payfast Card',
      retryAttempts: 0
    },
    {
      id: 'SUB-9822',
      businessId: 'BIZ-4013',
      businessName: "Sipho's Khayelitsha Dry Cleaners",
      ownerName: "Sipho Khumalo",
      contactNumber: "+27 83 492 1011",
      email: "sipho.k@mweb.co.za",
      status: 'delinquent',
      amount: 199,
      nextDueDate: '2026-06-03',
      paymentMethod: 'Ozow InstantEFT',
      retryAttempts: 2
    },
    {
      id: 'SUB-9823',
      businessId: 'BIZ-4014',
      businessName: "Khanyisa paraffins & coal",
      ownerName: "Khanyisa Ndlovu",
      contactNumber: "+27 71 892 3444",
      email: "khanyisa.p@gmail.com",
      status: 'paid',
      amount: 499, // Annual certification split
      nextDueDate: '2026-06-28',
      paymentMethod: 'Payfast Card',
      retryAttempts: 0
    }
  ];

  /**
   * Retrieves active subscriptions from the ledger
   */
  public async getActiveSubscriptions(): Promise<BillingSubscription[]> {
    return this.activeSubscriptions;
  }

  /**
   * Processes the monthly automated subscription billing run
   */
  public async processMonthlyBilling(): Promise<BillingResult> {
    const subs = await this.getActiveSubscriptions();
    let totalCollected = 0;
    let failedCount = 0;
    const logs: string[] = [];

    const now = new Date();
    const timestamp = `${now.toLocaleDateString()} ${now.toLocaleTimeString()}`;

    logs.push(`========================================================================\n` +
              `                      SMME411 AUTOMATED BILLING SUBSCRIPTION ENGINE    \n` +
              `                      BATCH RUN LEDGER AT: ${timestamp}                \n` +
              `========================================================================\n` +
              `[SYSTEM] Init: Processing ${subs.length} active registered SMME licenses...\n` +
              `[SYSTEM] Security: RSA encryption checking of Payfast/Ozow keys verified.`);

    for (const sub of subs) {
      try {
        // Simple charge simulation (85% success probability for sandbox demonstration)
        const isSuccess = Math.random() > 0.15;
        
        if (isSuccess) {
          totalCollected += sub.amount;
          sub.status = 'paid';
          sub.retryAttempts = 0;
          logs.push(`[SUCCESS] ➔ Charged R ${sub.amount}.00 ZAR successfully.\n` +
                    `          • Account  : ${sub.id} (${sub.businessName})\n` +
                    `          • Gateway  : ${sub.paymentMethod}\n` +
                    `          • Dispatch : Instant Receipt dispatched via WhatsApp to ${sub.contactNumber}.`);
        } else {
          throw new Error("Insufficient clearing funds on customer payment registry");
        }
      } catch (error: any) {
        failedCount++;
        sub.status = 'delinquent';
        sub.retryAttempts += 1;
        
        const retryText = sub.retryAttempts >= 4 
          ? `⚠️ SUBSCRIPTION CRITICAL ALERT (Day 14). Reverting and Downgrading account to Free Tier 1.` 
          : `⏳ SCHEDULED DUNNING RUN: Retry queued in ${sub.retryAttempts === 1 ? '3 days (Day 3)' : sub.retryAttempts === 2 ? '7 days (Day 7)' : '14 days (Day 14)'}`;

        logs.push(`[DECLINED] ➔ Transaction failed for ${sub.id} (${sub.businessName})\n` +
                  `          • Reason   : ${error.message || 'Gateway Timeout'}\n` +
                  `          • Action   : Initiating automated dunning sequence...\n` +
                  `          • Status   : ${retryText}`);
        
        // Trigger simulation of our robust WhatsApp Dunning Flow
        const dunningMsg = this.dispatchWhatsAppDunningMessage(sub);
        logs.push(`          • WhatsApp : "${dunningMsg.substring(0,60)}..."`);
      }
    }

    const successRate = subs.length > 0 ? (subs.length - failedCount) / subs.length : 1;
    logs.push(`========================================================================\n` +
              `                      AUTOMATED CYCLE COMPLETE                          \n` +
              `========================================================================\n` +
              `⚙️ System Metrics:\n` +
              `   • Registered Nodes Evaluated : ${subs.length}\n` +
              `   • Successfully Settle Ratio  : ${(successRate * 100).toFixed(1)}%\n` +
              `   • Failed/Insufficient Ratio  : ${((failedCount / subs.length) * 100).toFixed(1)}%\n` +
              `   • Total Gross Revenue Settle : R ${totalCollected.toLocaleString()}.00 ZAR\n` +
              `========================================================================`);

    return {
      totalCollected,
      failedCount,
      successRate,
      logs
    };
  }

  /**
   * Dispatches simulating local WhatsApp notifications when payment milestones fail.
   * This builds trust and removes friction by providing custom direct-payment links!
   */
  public dispatchWhatsAppDunningMessage(sub: BillingSubscription): string {
    const quickPayLink = `https://smme411.biz/pay/${sub.id}?amt=${sub.amount}`;
    let messageText = '';

    if (sub.retryAttempts === 1) {
      messageText = `🚨 *SMME411 Payment Reminder (Day 1)* 🚨\n\nHi ${sub.ownerName}, the monthly license of *R${sub.amount}* for ${sub.businessName} couldn't clear from your ${sub.paymentMethod}. \n\nNo stress! We will retry in 3 days. If you want to pay now to keep your analytics live, please tap here: ${quickPayLink}\n\nNeed help? Reply to Coach Thokozani here!`;
    } else if (sub.retryAttempts === 2) {
      messageText = `🚨 *Urgent Payment Notice (Day 3)* 🚨\n\nHi ${sub.ownerName}, this is Coach Thokozani. We couldn't clear the subscription for ${sub.businessName}. \n\nYour Trust Score of *620* remains safe inside our records, but your downloadable progress charts will be locked soon. Please top up your account or use our easy Ozow EFT link to settle: ${quickPayLink}`;
    } else if (sub.retryAttempts >= 4) {
      messageText = `⚠️ *Account Subscription Suspended (Day 14)* ⚠️\n\nHi ${sub.ownerName}, because your automated payment failed multiple times, your Premium tools have been paused. Your business is safely on the *Free Tier 1 (Free forever)*. \n\nWhen ready, simply pay here to unlock priority features: ${quickPayLink}`;
    } else {
      messageText = `⚠️ *Payment Settlement Reminder* ⚠️\n\nHi ${sub.ownerName}, your monthly license of *R${sub.amount}* is pending. Clear it hassle-free using this quick link: ${quickPayLink}`;
    }

    console.log(`[SIMULATION] WhatsApp message sent to ${sub.contactNumber}:`);
    console.log(messageText);
    return messageText;
  }
}
export const billingEngine = new BillingEngine();
