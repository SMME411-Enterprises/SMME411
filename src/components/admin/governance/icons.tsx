// src/components/admin/governance/icons.tsx
//
// lucide-react has no filled play/pause glyphs matching the rest of
// OwnerGovernanceHub's icon set -- shared by the stakeholder directory's
// suspend/activate toggle.
import React from 'react';

export function Play(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg fill="currentColor" viewBox="0 0 24 24" {...props}>
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}

export function Pause(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg fill="currentColor" viewBox="0 0 24 24" {...props}>
      <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
    </svg>
  );
}
