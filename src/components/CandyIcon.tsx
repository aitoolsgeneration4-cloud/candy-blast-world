import React from 'react';
import { CandyColor, ObjectiveKind } from '../game/types';

interface CandyIconProps {
  color: CandyColor;
  size?: number;
  className?: string;
}

const COLOR_HEX: Record<CandyColor, [string, string, string]> = {
  red: ['#ff8fa3', '#ef233c', '#9b0b22'],
  blue: ['#7dd3fc', '#0284c7', '#075985'],
  green: ['#86efac', '#16a34a', '#14532d'],
  yellow: ['#fef08a', '#f59e0b', '#b45309'],
  purple: ['#d8b4fe', '#9333ea', '#581c87'],
  orange: ['#fdba74', '#f97316', '#9a3412'],
};

export const CandyIcon: React.FC<CandyIconProps> = ({ color, size = 28, className = '' }) => {
  const [light, main, dark] = COLOR_HEX[color];
  const gradId = `cg-${color}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={gradId} cx="35%" cy="30%" r="72%">
          <stop offset="0%" stopColor={light} />
          <stop offset="52%" stopColor={main} />
          <stop offset="100%" stopColor={dark} />
        </radialGradient>
      </defs>
      {color === 'red' && (
        <path
          d="M20 34 C5 24 5 9 13.5 9 C17.5 9 19.5 12 20 14 C20.5 12 22.5 9 26.5 9 C35 9 35 24 20 34 Z"
          fill={`url(#${gradId})`}
          stroke="#ffd6e0"
          strokeWidth="1.5"
        />
      )}
      {color === 'blue' && (
        <path
          d="M20 5 C29 16 33 22 31 28 C29 35 11 35 9 28 C7 22 11 16 20 5 Z"
          fill={`url(#${gradId})`}
          stroke="#e0f2fe"
          strokeWidth="1.5"
        />
      )}
      {color === 'green' && (
        <rect
          x="6.5"
          y="6.5"
          width="27"
          height="27"
          rx="8"
          fill={`url(#${gradId})`}
          stroke="#dcfce7"
          strokeWidth="1.5"
        />
      )}
      {color === 'yellow' && (
        <path
          d="M20 4.5 L24.6 13.8 L34.8 15.2 L27.4 22.4 L29.2 32.6 L20 27.7 L10.8 32.6 L12.6 22.4 L5.2 15.2 L15.4 13.8 Z"
          fill={`url(#${gradId})`}
          stroke="#fef9c3"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      )}
      {color === 'purple' && (
        <path
          d="M20 4.5 Q31 12 34 20 Q31 28 20 35.5 Q9 28 6 20 Q9 12 20 4.5 Z"
          fill={`url(#${gradId})`}
          stroke="#f3e8ff"
          strokeWidth="1.5"
        />
      )}
      {color === 'orange' && (
        <polygon
          points="20,5 33,12.5 33,27.5 20,35 7,27.5 7,12.5"
          fill={`url(#${gradId})`}
          stroke="#ffedd5"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      )}
      <ellipse cx="15" cy="14" rx="5" ry="2.4" transform="rotate(-32 15 14)" fill="#ffffff" opacity="0.72" />
    </svg>
  );
};

export const ObjectiveIcon: React.FC<{
  kind: ObjectiveKind;
  color?: CandyColor;
  size?: number;
}> = ({ kind, color = 'red', size = 26 }) => {
  if (kind === 'color') return <CandyIcon color={color} size={size} />;
  if (kind === 'jelly') {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
        <rect x="5" y="5" width="30" height="30" rx="8" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="2.5" />
        <rect x="9" y="9" width="22" height="22" rx="5" fill="#0ea5e9" stroke="#ffffff" strokeWidth="1.5" opacity="0.8" />
        <rect x="11" y="10" width="12" height="4" rx="2" fill="#ffffff" opacity="0.65" />
      </svg>
    );
  }
  if (kind === 'chocolate') {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
        <rect x="5" y="6" width="30" height="28" rx="6" fill="#5c2f14" stroke="#3b1c0e" strokeWidth="2" />
        <rect x="10" y="11" width="20" height="18" rx="3" fill="#7c4320" stroke="#a86438" strokeWidth="1.5" />
        <rect x="11" y="11.5" width="18" height="3.5" rx="1.5" fill="#ffe4c4" opacity="0.3" />
      </svg>
    );
  }
  if (kind === 'special') {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
        <circle cx="20" cy="20" r="14" fill="#4b2511" stroke="#fde68a" strokeWidth="2.5" />
        <circle cx="20" cy="11" r="3" fill="#ff4d6d" />
        <circle cx="28" cy="15.5" r="3" fill="#ffd166" />
        <circle cx="28" cy="24.5" r="3" fill="#06d6a0" />
        <circle cx="20" cy="29" r="3" fill="#38bdf8" />
        <circle cx="12" cy="24.5" r="3" fill="#a855f7" />
        <circle cx="12" cy="15.5" r="3" fill="#fb923c" />
        <circle cx="20" cy="20" r="3.6" fill="#ffffff" />
      </svg>
    );
  }
  // Score star
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <path
        d="M20 4 L25 14 L36 15.6 L28 23.4 L29.8 34.4 L20 29.2 L10.2 34.4 L12 23.4 L4 15.6 L15 14 Z"
        fill="#fbbf24"
        stroke="#fef3c7"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
};
