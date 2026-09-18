// src/components/navigation/Breadcrumbs.tsx
import React from 'react';

interface BreadcrumbsProps {
  path: string[];
}

export function Breadcrumbs({ path }: BreadcrumbsProps) {
  return (
    <nav className="flex items-center space-x-2 text-xxs font-mono text-slate-500 my-3">
      {path.map((item, index) => (
        <React.Fragment key={index}>
          {index > 0 && <span className="text-slate-700 font-bold">/</span>}
          <span className={index === path.length - 1 ? 'text-indigo-400 font-bold' : 'hover:text-slate-350 transition-colors'}>
            {item}
          </span>
        </React.Fragment>
      ))}
    </nav>
  );
}

export default Breadcrumbs;
