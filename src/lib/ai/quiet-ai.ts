// src/lib/ai/quiet-ai.ts

export const QUIET_AI = {
  // AI should observe, recommend, remind, forecast, summarize
  modes: {
    observe: {
      description: "Watch silently, don't interrupt",
      triggers: ['revenue_change', 'trust_change', 'compliance_expiry'],
      action: 'Log observation, only surface if urgent',
    },
    recommend: {
      description: 'Suggest actions when relevant',
      triggers: ['opportunity_detected', 'improvement_possible'],
      action: 'Show as recommendation, not a popup',
    },
    remind: {
      description: 'Gentle reminders for deadlines',
      triggers: ['deadline_approaching', 'action_due'],
      action: 'Show in tasks, not as a notification',
    },
    forecast: {
      description: 'Predict future outcomes',
      triggers: ['revenue_trend', 'funding_readiness'],
      action: 'Show in insights, not as an alert',
    },
    summarize: {
      description: 'Brief daily summary',
      triggers: ['morning', 'user_login'],
      action: 'Show in dashboard, not as a popup',
    },
  },
  
  // When AI should NOT interrupt
  quietTimes: {
    daily: ['08:00-09:00', '12:00-13:00', '17:00-18:00'],
    afterNotification: 300000, // 5 minutes after any notification
    maxInterruptions: 3, // per day
  },
  
  // Communication style
  style: {
    brief: true,
    actionable: true,
    warmButProfessional: true,
    noFluff: true,
  },
};
