import React from 'react';

interface LogoSMME411Props {
  size?: number; // width & height in pixels (e.g. 32, 48, 64)
  className?: string;
  withText?: boolean;
}

export function LogoSMME411({ size = 48, className = '', withText = false }: LogoSMME411Props) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`} id="smme411-logo-container">
      {/* SVG Icon matching the logo */}
      <svg 
        width={size} 
        height={size} 
        viewBox="0 0 100 100" 
        className="shrink-0 drop-shadow-md select-none transition-transform hover:scale-105 duration-200"
        id="smme411-svg-logo"
      >
        <defs>
          {/* Main blue card gradient */}
          <linearGradient id="smmeBgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#253e75" />
            <stop offset="35%" stopColor="#122247" />
            <stop offset="100%" stopColor="#070e1f" />
          </linearGradient>
          {/* Flame Orange wedge gradient */}
          <linearGradient id="smmeOrangeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ff8a00" />
            <stop offset="100%" stopColor="#ea580c" />
          </linearGradient>
          {/* Metallic indigo structural gauge gradient -- matches the
              system's indigo-400/500 accent instead of an unrelated sky
              blue */}
          <linearGradient id="smmeIceGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="40%" stopColor="#e0e7ff" />
            <stop offset="100%" stopColor="#818cf8" />
          </linearGradient>
          {/* Inner shadow/bevel look */}
          <filter id="smmeInsetShadow" x="-10%" y="-10%" width="120%" height="120%">
            <feOffset dx="0" dy="1"/>
            <feGaussianBlur stdDeviation="1" result="offset-blur"/>
            <feComposite operator="out" in="SourceGraphic" in2="offset-blur" result="inverse"/>
            <feFlood floodColor="black" floodOpacity="0.4" result="color"/>
            <feComposite operator="in" in="color" in2="inverse" result="shadow"/>
            <feComposite operator="over" in="shadow" in2="SourceGraphic"/>
          </filter>
        </defs>

        {/* Rounded square container with rounded corners (rx=25) */}
        <rect 
          width="90" 
          height="90" 
          x="5" 
          y="5" 
          rx="24" 
          ry="24" 
          fill="url(#smmeBgGrad)" 
          stroke="#20335e" 
          strokeWidth="2.5" 
        />

        {/* Diagonal gloss highlight from corner (from top-right quadrant down) */}
        <path 
          d="M5 29 C5 15, 15 5, 29 5 L95 5 L5 95 Z" 
          fill="#ffffff" 
          opacity="0.06" 
          pointerEvents="none"
        />

        {/* Orange wedge triangle pointing up-right */}
        <path 
          d="M20 40 L20 78 L46 78 Z" 
          fill="url(#smmeOrangeGrad)" 
          className="drop-shadow-[0_2px_4px_rgba(234,88,12,0.3)]"
        />

        {/* Light ice-blue inverted T-bar with rounded cylinder caps */}
        <path 
          d="M46 36 
             C46 33.5, 54 33.5, 54 36 
             L54 70 
             L75 70 
             C77.5 70, 77.5 77.5, 75 77.5 
             L25 77.5 
             C22.5 77.5, 22.5 70, 25 70 
             L46 70 
             Z" 
          fill="url(#smmeIceGrad)"
          filter="url(#smmeInsetShadow)"
          className="drop-shadow-[0_3px_6px_rgba(129,140,248,0.25)]"
        />
      </svg>

      {/* Styled brand text aligned exactly with the core logo font hierarchy */}
      {withText && (
        <div className="flex items-baseline font-sans select-none" id="smme411-inline-typography">
          <span className="text-xl md:text-2xl font-black tracking-tight text-[#f1f5f9] font-sans">
            SMME
          </span>
          <span className="text-xl md:text-2xl font-black bg-gradient-to-r from-[#ff8a00] to-[#ea580c] -webkit-background-clip: text; background-clip: text; color: transparent ml-0.5 font-sans">
            411
          </span>
        </div>
      )}
    </div>
  );
}

export default LogoSMME411;
