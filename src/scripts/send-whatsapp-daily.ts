// @ts-nocheck
import { logInfo } from '../lib/logger';
// src/scripts/send-whatsapp-daily.ts

async function sendDailyWhatsApp() {
  logInfo('📱 Sending daily WhatsApp broadcast...');
  
  // 1. Get today's content
  const content = await getDailyContent();
  
  // 2. Segment users by preference
  const users = await getUsersByPreference('whatsapp', 'daily');
  
  // 3. Send in batches (rate limiting)
  const batchSize = 50;
  const batches = chunk(users, batchSize);
  
  for (const batch of batches) {
    await Promise.all(batch.map(user => 
      sendWhatsAppMessage(user.phone, {
        type: 'template',
        template: 'daily_update',
        components: [{
          type: 'body',
          parameters: [
            { type: 'text', text: user.name },
            { type: 'text', text: content.tip },
            { type: 'text', text: content.opportunity },
            { type: 'text', text: content.cta }
          ]
        }]
      })
    ));
    
    // Wait 2 seconds between batches (rate limit)
    await sleep(2000);
  }
  
  logInfo(`✅ Daily WhatsApp sent to ${users.length} users`);
}
