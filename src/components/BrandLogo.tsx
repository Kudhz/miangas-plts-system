import React from 'react';

interface BrandLogoProps {
  size?: number;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 40, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`shrink-0 ${className}`}
    aria-hidden="true"
  >
    <rect width="64" height="64" rx="16" fill="var(--c-primary)" />
    {/* Subtle top highlight */}
    <rect width="64" height="32" rx="16" fill="#ffffff" fillOpacity="0.10" />
    {/* Rising Sun */}
    <path d="M21 30a11 11 0 0 1 22 0" fill="#fde047" />
    {/* Sun Rays */}
    <g stroke="#fde047" strokeWidth="2.6" strokeLinecap="round">
      <line x1="32" y1="11" x2="32" y2="15" />
      <line x1="17" y1="17" x2="20" y2="20" />
      <line x1="47" y1="17" x2="44" y2="20" />
    </g>
    {/* Solar Panel Grid */}
    <path
      d="M13 49L18 33H46L51 49H13Z"
      fill="#ffffff"
      fillOpacity="0.16"
      stroke="var(--c-primary-fg)"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <line x1="15.5" y1="41" x2="48.5" y2="41" stroke="var(--c-primary-fg)" strokeWidth="2" />
    <line x1="26" y1="33" x2="24" y2="49" stroke="var(--c-primary-fg)" strokeWidth="2" />
    <line x1="38" y1="33" x2="40" y2="49" stroke="var(--c-primary-fg)" strokeWidth="2" />
    {/* Energy Bolt */}
    <path d="M33.5 34L28 42.5H32.5L30.5 49L36 40.5H31.5L33.5 34Z" fill="#fde047" />
  </svg>
);
