import React from 'react';
import { TeamData } from '../efootball/types';

function toHex(color: number): string {
  return `#${color.toString(16).padStart(6, '0')}`;
}

interface JerseyGlyphProps {
  team: TeamData;
  size?: number;
  className?: string;
}

export const JerseyGlyph: React.FC<JerseyGlyphProps> = ({ team, size = 40, className = '' }) => {
  const primary = toHex(team.primaryColor);
  const secondary = toHex(team.secondaryColor);
  const clipId = `jersey-${team.shortName}-${size}`;

  const renderPattern = () => {
    switch (team.pattern) {
      case 'stripes':
        return (
          <g clipPath={`url(#${clipId})`}>
            <rect x="0" y="0" width="64" height="64" fill={primary} />
            <rect x="16" y="0" width="8" height="64" fill={secondary} />
            <rect x="28" y="0" width="8" height="64" fill={secondary} />
            <rect x="40" y="0" width="8" height="64" fill={secondary} />
          </g>
        );
      case 'hoops':
        return (
          <g clipPath={`url(#${clipId})`}>
            <rect x="0" y="0" width="64" height="64" fill={primary} />
            <rect x="0" y="18" width="64" height="9" fill={secondary} />
            <rect x="0" y="34" width="64" height="9" fill={secondary} />
            <rect x="0" y="50" width="64" height="9" fill={secondary} />
          </g>
        );
      case 'halves':
        return (
          <g clipPath={`url(#${clipId})`}>
            <rect x="0" y="0" width="32" height="64" fill={primary} />
            <rect x="32" y="0" width="32" height="64" fill={secondary} />
          </g>
        );
      case 'sash':
        return (
          <g clipPath={`url(#${clipId})`}>
            <rect x="0" y="0" width="64" height="64" fill={primary} />
            <polygon points="8,8 22,8 56,58 42,58" fill={secondary} />
          </g>
        );
      default:
        return (
          <g clipPath={`url(#${clipId})`}>
            <rect x="0" y="0" width="64" height="64" fill={primary} />
            <rect x="0" y="12" width="12" height="10" fill={secondary} opacity="0.9" />
            <rect x="52" y="12" width="12" height="10" fill={secondary} opacity="0.9" />
          </g>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-label={team.arabicName}
    >
      <defs>
        <clipPath id={clipId}>
          <path d="M21 8 L43 8 L58 18 L51 31 L44 27 L44 56 L20 56 L20 27 L13 31 L6 18 Z" />
        </clipPath>
      </defs>
      {renderPattern()}
      {/* Jersey outline & collar */}
      <path
        d="M21 8 L43 8 L58 18 L51 31 L44 27 L44 56 L20 56 L20 27 L13 31 L6 18 Z"
        fill="none"
        stroke="rgba(255,255,255,0.45)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M24 8 Q32 16 40 8"
        fill="none"
        stroke={secondary}
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Subtle fabric fold shadow */}
      <path
        d="M20 27 L24 31 L24 56 L20 56 Z M44 27 L40 31 L40 56 L44 56 Z"
        fill="rgba(0,0,0,0.22)"
      />
    </svg>
  );
};
