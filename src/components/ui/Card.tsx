// src/components/ui/Card.tsx
import React from 'react';
import { componentStyles } from '@/lib/design-system/tokens';

// Radius isn't uniform across the app by convention -- smaller inline
// cards tend to use xl, larger feature/dashboard cards 2xl, and
// modals/certificates 3xl -- so this stays a prop rather than forcing
// one radius on every card. Default stays 'xl' to match this
// component's existing (pre-consolidation) behavior.
type CardRadius = 'xl' | '2xl' | '3xl';

interface CardProps {
  children: React.ReactNode;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  radius?: CardRadius;
  className?: string;
  hover?: boolean;
  onClick?: () => void;
  id?: string;
}

const RADIUS_STYLES: Record<CardRadius, string> = {
  xl: 'rounded-xl',
  '2xl': 'rounded-2xl',
  '3xl': 'rounded-3xl',
};

export function Card({
  children,
  padding = 'md',
  radius = 'xl',
  className = '',
  hover = false,
  onClick,
  id,
}: CardProps) {
  // componentStyles.card.base already includes 'rounded-xl' -- strip it
  // out so the radius prop is the single source of truth instead of two
  // competing classes landing in the same className string.
  const baseStyles = componentStyles.card.base.replace(/\brounded-\w+\b/, '').trim();
  const paddingStyles = componentStyles.card.padding[padding];

  return (
    <div
      id={id}
      className={`
        ${baseStyles}
        ${RADIUS_STYLES[radius]}
        ${paddingStyles}
        ${hover ? 'hover:border-slate-700 transition-all duration-200 cursor-pointer shadow-lg' : ''}
        ${className}
      `}
      onClick={onClick}
    >
      {children}
    </div>
  );
}
export default Card;
