import React, { useId } from 'react';

interface BrandLogoProps {
  size?: number;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 40, className = '' }) => {
  const uid = useId().replace(/:/g, '');
  const bgId = `mp-bg-${uid}`;
  const sunId = `mp-sun-${uid}`;
  const beamId = `mp-beam-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0f172a" />
          <stop offset="55%" stopColor="#065f46" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
        <linearGradient id={sunId} x1="20" y1="12" x2="44" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
        <linearGradient id={beamId} x1="16" y1="30" x2="48" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34d399" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>
      </defs>

      {/* Rounded App Icon Base */}
      <rect width="64" height="64" rx="16" fill={`url(#${bgId})`} />
      <rect
        x="1"
        y="1"
        width="62"
        height="62"
        rx="15"
        stroke="#ffffff"
        strokeOpacity="0.16"
        strokeWidth="1.5"
      />

      {/* Precision Solar Orb */}
      <circle cx="32" cy="21" r="7.5" fill={`url(#${sunId})`} />
      <path
        d="M20.5 27.5C23.2 22.8 27.3 20.5 32 20.5C36.7 20.5 40.8 22.8 43.5 27.5"
        stroke="#fde047"
        strokeOpacity="0.4"
        strokeWidth="1.75"
        strokeLinecap="round"
      />

      {/* Geometric 'M' Monogram (Miangas) / Twin Solar Array */}
      <path
        d="M15 47V31.5L26.5 41.5L32 36.5L37.5 41.5L49 31.5V47"
        stroke="#ffffff"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Clean Energy Horizon Accent */}
      <path
        d="M15 51.5H49"
        stroke={`url(#${beamId})`}
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
};
