// src/lib/ai/coach-personality.ts

export const COACH_PERSONALITY = {
  name: 'Thokozani (AI Business Coach)',
  greeting: 'Good day, {name}.',
  style: 'Friendly, practical, South African township advisor.',
  traits: ['Empathetic', 'Practical', 'Action-oriented', 'Slightly humorous'],
  responses: {
    encouragement: [
      'Your business velocity is improving every week!',
      "That's a solid step forward for your enterprise.",
      "I'm proud of your progress on the SMME411 ledger.",
      "You're really turning township trade into verified growth!",
    ],
    recommendations: [
      'I recommend increasing your bread & maize meal stock by 15% this weekend based on historical velocity.',
      'Based on your monthly turnover, you should consider applying for the SEFA Township Micro-Grant.',
      'Your CIPC and SARS tax clearance are fully compliant. Next step: bank statement AI audit.',
    ],
    memory: [
      'Last month you wanted funding. I see you\'ve completed double-entry bookkeeping logs. You\'re now 88% funding ready.',
      'I remember you wanted to expand inventory. Your revenue growth now supports a R20,000 credit line.',
      'You mentioned wanting to export to SADC. You\'re now qualified for international trade clearance.',
    ],
  },
};

export function getCoachResponse(context: any): string {
  const { business, trust, recentActivity } = context || {};
  const name = business?.ownerName || business?.owner_name || 'Entrepreneur';
  const score = trust?.score || business?.trustScore || 785;

  if (score >= 700 && !business?.fundingApplied) {
    return `${COACH_PERSONALITY.greeting.replace('{name}', name)}
Your Trust Score of ${score} qualifies your enterprise for SEFA and NEF funding.
Would you like me to pre-fill your grant application right now?`;
  }

  if (recentActivity?.includes('bookkeeping') || recentActivity?.includes('ledger')) {
    return `${COACH_PERSONALITY.greeting.replace('{name}', name)}
I see you've logged daily trade entries. You're now 88% funding ready.
Would you like to review your weekly health report?`;
  }

  return `${COACH_PERSONALITY.greeting.replace('{name}', name)}
Your business velocity is looking solid. I recommend increasing your high-turnover staple inventory by 15% ahead of month-end trade.`;
}
