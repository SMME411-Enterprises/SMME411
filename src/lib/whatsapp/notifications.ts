// src/lib/whatsapp/notifications.ts

export const WHATSAPP_NOTIFICATIONS = {
  trust_score_update: (score: number) => ({
    message: `📊 Your Trust Score is now ${score}. ${score > 700 ? 'Congratulations!' : 'Keep going!'}`,
    action: 'Type "trust" to see details',
  }),
  certificate_earned: (level: string) => ({
    message: `🎉 Congratulations! You've earned a ${level} certificate.`,
    action: 'Type "certificate" to view it',
  }),
  funding_approved: (amount: number | string) => ({
    message: `💰 Your funding of R${amount} has been approved!`,
    action: 'Type "funding" to see details',
  }),
  compliance_reminder: (deadline: string) => ({
    message: `⚠️ Compliance deadline approaching: ${deadline}`,
    action: 'Type "compliance" to take action',
  }),
};
