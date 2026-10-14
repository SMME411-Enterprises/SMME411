// src/lib/ux/visual-hierarchy.ts

export interface PriorityItem {
  deadline?: number; // hours remaining
  impact?: number; // score 0 - 100
  [key: string]: any;
}

export const VISUAL_HIERARCHY = {
  // Priority levels
  priorities: {
    critical: {
      label: 'Critical',
      color: 'red',
      action: 'Do this now',
      examples: ['Verification expired', 'Compliance deadline today', 'Security alert'],
    },
    high: {
      label: 'High',
      color: 'orange',
      action: 'Do this today',
      examples: ['Trust Score below 500', 'Funding opportunity closing', 'Document required'],
    },
    medium: {
      label: 'Medium',
      color: 'blue',
      action: 'Do this this week',
      examples: ['Complete profile', 'Add supplier', 'Update inventory'],
    },
    low: {
      label: 'Low',
      color: 'gray',
      action: 'Do this when you have time',
      examples: ['Browse marketplace', 'Read academy article', 'Join community'],
    },
  },
  
  // Visual indicators
  indicators: {
    critical: '🔴',
    high: '🟠',
    medium: '🔵',
    low: '⚪',
  },
  
  // Scoring function
  calculatePriority: (item: PriorityItem): 'critical' | 'high' | 'medium' | 'low' => {
    if (item.deadline !== undefined && item.deadline < 24) return 'critical';
    if (item.deadline !== undefined && item.deadline < 72) return 'high';
    if (item.impact !== undefined && item.impact > 50) return 'high';
    if (item.impact !== undefined && item.impact > 20) return 'medium';
    return 'low';
  },
};
