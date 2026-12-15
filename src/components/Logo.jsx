import React from 'react';

export default function Logo({ compact = false }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none group">
      <svg
        width="38"
        height="38"
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 drop-shadow-[0_0_12px_rgba(168,85,247,0.6)] transition-transform duration-300 group-hover:scale-105"
      >
        <defs>
          <linearGradient id="dipzLogoGrad" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
            <stop stopColor="#00D4FF" />
            <stop offset="0.52" stopColor="#8B5CF6" />
            <stop offset="1" stopColor="#D946EF" />
          </linearGradient>
        </defs>
        <path
          d="M24 3L42 12V27C42 36.5 33.8 42.8 24 46C14.2 42.8 6 36.5 6 27V12L24 3Z"
          fill="#0B0E1D"
          stroke="url(#dipzLogoGrad)"
          strokeWidth="2.6"
        />
        <path
          d="M26.5 11L15 25.5H23.2L20.5 37L33 22H24.6L26.5 11Z"
          fill="url(#dipzLogoGrad)"
        />
      </svg>
      {!compact && (
        <div className="leading-none">
          <span className="font-display text-lg sm:text-xl font-extrabold tracking-wider bg-gradient-to-r from-white via-purple-200 to-cyan-300 bg-clip-text text-transparent">
            DIPZ<span className="text-cyan-400">.STORE</span>
          </span>
          <span className="block text-[10px] tracking-[0.22em] text-purple-300/80 font-semibold mt-0.5">
            TOKO GAME DIGITAL
          </span>
        </div>
      )}
    </div>
  );
}
