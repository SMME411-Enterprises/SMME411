// src/components/ui/ContextualMessage.tsx
import React from 'react';

interface ContextualMessageProps {
  trustScore: number;
  businessType?: string;
}

export function ContextualMessage({ trustScore, businessType = 'SMME' }: ContextualMessageProps) {
  const getMessage = () => {
    if (trustScore >= 850) {
      return `🌟 Your business profile is stronger than 95% of similar businesses. You're in the top tier!`;
    }
    if (trustScore >= 700) {
      return `📈 Your business profile is stronger than 70% of similar businesses. Keep going!`;
    }
    if (trustScore >= 500) {
      return `📊 Your business is on the right track. Complete verification to boost your Trust Score.`;
    }
    return `🚀 Start building your business profile to get your first Trust Score.`;
  };

  return (
    <div className="p-4 bg-indigo-500/10 rounded-xl border border-indigo-500/20 my-4">
      <p className="text-indigo-300 text-xs font-medium leading-relaxed">{getMessage()}</p>
    </div>
  );
}

export default ContextualMessage;
