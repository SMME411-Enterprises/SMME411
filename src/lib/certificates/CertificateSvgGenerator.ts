export interface CertificateSvgParams {
  businessName: string;
  location: string;
  trustScore: number;
  level: string;
  verificationId: string;
  issueDate: string;
  expiryDate: string;
}

/**
 * Builds the decorative SVG certificate markup for a verified business and
 * triggers a browser download of it. Extracted from VerifyPage.tsx, which
 * is the only caller.
 */
export function downloadCertificateSvg(result: CertificateSvgParams): void {
  const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">
      <rect width="800" height="600" fill="#020617"/>
      <defs>
        <linearGradient id="gold-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#fbbf24" />
          <stop offset="50%" stop-color="#f59e0b" />
          <stop offset="100%" stop-color="#d97706" />
        </linearGradient>
        <linearGradient id="indigo-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#818cf8" />
          <stop offset="100%" stop-color="#4f46e5" />
        </linearGradient>
      </defs>

      <!-- Outer Decorative Border -->
      <rect x="20" y="20" width="760" height="560" rx="15" fill="none" stroke="url(#gold-grad)" stroke-width="4" stroke-opacity="0.8"/>
      <rect x="30" y="30" width="740" height="540" rx="10" fill="none" stroke="#1e293b" stroke-width="1"/>

      <!-- Corner Decorative Accents -->
      <path d="M 20 50 L 50 20 M 20 60 L 60 20 M 20 70 L 70 20" stroke="url(#gold-grad)" stroke-width="2"/>
      <path d="M 780 50 L 750 20 M 780 60 L 740 20 M 780 70 L 730 20" stroke="url(#gold-grad)" stroke-width="2"/>
      <path d="M 20 550 L 50 580 M 20 540 L 60 580 M 20 530 L 70 580" stroke="url(#gold-grad)" stroke-width="2"/>
      <path d="M 780 550 L 750 580 M 780 540 L 740 580 M 780 530 L 730 580" stroke="url(#gold-grad)" stroke-width="2"/>

      <!-- Header -->
      <g transform="translate(400, 110)" text-anchor="middle">
        <text y="-30" font-family="'Courier New', Courier, monospace" font-size="12" fill="#818cf8" letter-spacing="4" font-weight="bold">SMME411 TRUST NETWORK</text>
        <text y="5" font-family="system-ui, sans-serif" font-size="28" fill="#ffffff" letter-spacing="2" font-weight="950">CERTIFICATE OF TRUST COMPLIANCE</text>
        <line x1="-150" y1="20" x2="150" y2="20" stroke="url(#gold-grad)" stroke-width="2"/>
      </g>

      <!-- Main Content -->
      <g transform="translate(400, 210)" text-anchor="middle">
        <text font-family="system-ui, sans-serif" font-size="14" fill="#64748b" font-style="italic">This official credential certifies that the township operator</text>
        <text y="45" font-family="system-ui, sans-serif" font-size="32" fill="#ffffff" font-weight="bold" letter-spacing="1">${result.businessName.toUpperCase()}</text>
        <text y="80" font-family="system-ui, sans-serif" font-size="13" fill="#64748b">located in <tspan fill="#e2e8f0" font-weight="bold">${result.location}</tspan> has successfully passed the SMME411 digital verification audit.</text>
      </g>

      <!-- Details Box / Metrics -->
      <g transform="translate(100, 340)">
        <rect width="600" height="110" rx="12" fill="#0f172a" stroke="#1e293b" stroke-width="1.5"/>

        <!-- Score block -->
        <g transform="translate(40, 25)">
          <text font-family="system-ui, sans-serif" font-size="10" fill="#64748b" font-weight="bold">TRUST SCORE INDEX</text>
          <text y="35" font-family="'Courier New', Courier, monospace" font-size="28" fill="#818cf8" font-weight="900">${result.trustScore} PTS</text>
          <text y="60" font-family="system-ui, sans-serif" font-size="10" fill="#22c55e" font-weight="bold">● FULL COMPLIANCE</text>
        </g>

        <!-- Stage block -->
        <g transform="translate(240, 25)">
          <text font-family="system-ui, sans-serif" font-size="10" fill="#64748b" font-weight="bold">GROWTH CATEGORY</text>
          <text y="35" font-family="system-ui, sans-serif" font-size="24" fill="#ffffff" font-weight="bold">${result.level} LEVEL</text>
          <text y="60" font-family="system-ui, sans-serif" font-size="10" fill="#e2e8f0">VERIFIED MEMBER</text>
        </g>

        <!-- ID block -->
        <g transform="translate(420, 25)">
          <text font-family="system-ui, sans-serif" font-size="10" fill="#64748b" font-weight="bold">VERIFICATION SERIAL ID</text>
          <text y="35" font-family="'Courier New', Courier, monospace" font-size="14" fill="#f59e0b" font-weight="bold">${result.verificationId}</text>
          <text y="60" font-family="system-ui, sans-serif" font-size="10" fill="#64748b">ISSUED: ${new Date(result.issueDate).toLocaleDateString()}</text>
        </g>
      </g>

      <!-- Signatures and Seal -->
      <g transform="translate(200, 510)">
        <circle cx="0" cy="0" r="28" fill="url(#gold-grad)" opacity="0.15"/>
        <circle cx="0" cy="0" r="22" fill="none" stroke="url(#gold-grad)" stroke-width="1.5" stroke-dasharray="4,2"/>
        <polygon points="0,-12 4,-3 13,-3 6,3 9,12 0,6 -9,12 -6,3 -13,-3 -4,-3" fill="url(#gold-grad)"/>
        <text y="38" font-family="system-ui, sans-serif" font-size="8" fill="#94a3b8" text-anchor="middle" letter-spacing="1">VERIFIED SECURITY</text>
      </g>

      <g transform="translate(600, 510)" text-anchor="middle">
        <path d="M -60 -15 C -40 -35 -20 -5 0 -25 C 20 -45 40 -15 60 -30" fill="none" stroke="#818cf8" stroke-width="2" opacity="0.75"/>
        <line x1="-80" y1="0" x2="80" y2="0" stroke="#334155" stroke-width="1"/>
        <text y="15" font-family="system-ui, sans-serif" font-size="9" fill="#94a3b8" font-weight="bold">SMME411 COMMISSIONER</text>
        <text y="28" font-family="system-ui, sans-serif" font-size="8" fill="#64748b">AUTHORITY DELEGATE</text>
      </g>

      <g transform="translate(400, 520)" text-anchor="middle">
        <text font-family="system-ui, sans-serif" font-size="8" fill="#475569">EXPIRATION THRESHOLD: ${new Date(result.expiryDate).toLocaleDateString()}</text>
        <text y="12" font-family="system-ui, sans-serif" font-size="7" fill="#334155">© ${new Date().getFullYear()} SMME411. ALL RIGHTS RESERVED.</text>
      </g>
    </svg>`;

  const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `SMME411_Certificate_${result.businessName.replace(/\s+/g, '_')}.svg`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
