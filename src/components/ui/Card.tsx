// src/components/ui/Card.tsx
import React from 'react';
import { componentStyles } from '@/lib/design-system/tokens';

interface CardProps {
  children: React.ReactNode;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  className?: string;
  hover?: boolean;
  onClick?: () => void;
  id?: string;
}

export function Card({
  children,
  padding = 'md',
  className = '',
  hover = false,
  onClick,
  id,
}: CardProps) {
  const baseStyles = componentStyles.card.base;
  const paddingStyles = componentStyles.card.padding[padding];
  
  return (
    <div
      id={id}
      className={`
        ${baseStyles}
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
