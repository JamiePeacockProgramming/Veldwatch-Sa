import React from 'react';

interface VeldwatchLogoProps {
  className?: string;
  size?: number;
}

/**
 * Adaptive VELDWATCH vector emblem:
 * - Outer aperture ring & coordinate crosshairs
 * - Topographic escarpment / Karoo horizon contour lines
 * - Crux (Southern Cross) four-star celestial telemetry motif
 * Adapts stroke/fill tokens automatically across Light (slate/mineral) and Dark (alabaster/amber-cyan) modes.
 */
export const VeldwatchLogo: React.FC<VeldwatchLogoProps> = ({
  className = '',
  size = 36,
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="VELDWATCH Observatory Emblem"
    >
      {/* Subtle architectural frame */}
      <rect
        x="1.5"
        y="1.5"
        width="37"
        height="37"
        rx="8"
        className="fill-[#f1efe9] stroke-[#c9c3b6] dark:fill-[#151c24] dark:stroke-[#2b3744]"
        strokeWidth="1"
      />

      {/* Aperture / Lens ring */}
      <circle
        cx="20"
        cy="20"
        r="12.5"
        className="stroke-[#1f2933] dark:stroke-[#e7e2d8]"
        strokeWidth="1.25"
        strokeDasharray="24 4 12 4"
      />

      {/* Inner reticle ticks */}
      <path
        d="M20 5.5V8.5M20 31.5V34.5M5.5 20H8.5M31.5 20H34.5"
        className="stroke-[#5a6570] dark:stroke-[#7e8d9c]"
        strokeWidth="1"
        strokeLinecap="round"
      />

      {/* Topographic Drakensberg / Karoo contour & SA horizon */}
      <path
        d="M9.5 24.5C12.2 24.5 13.8 19.8 16.5 19.8C18.6 19.8 19.9 22.3 22.0 21.8C24.2 21.3 25.4 17.5 27.5 17.5C29.0 17.5 29.8 19.2 30.8 20.8"
        className="stroke-[#166534] dark:stroke-[#38bdf8]"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M10.2 27.4C13.6 26.2 16.7 25.4 20.1 25.7C23.5 26.0 26.7 24.4 29.9 24.1"
        className="stroke-[#0f766e]/70 dark:stroke-[#f59e0b]/75"
        strokeWidth="1.15"
        strokeLinecap="round"
      />

      {/* Southern Cross (Crux) telemetry stars */}
      <circle cx="20" cy="11.4" r="1.15" className="fill-[#b45309] dark:fill-[#fbbf24]" />
      <circle cx="20" cy="16.2" r="0.95" className="fill-[#1e293b] dark:fill-[#f2efe9]" />
      <circle cx="17.2" cy="13.5" r="0.9" className="fill-[#1e293b] dark:fill-[#f2efe9]" />
      <circle cx="22.8" cy="13.9" r="0.95" className="fill-[#0f766e] dark:fill-[#38bdf8]" />
    </svg>
  );
};
