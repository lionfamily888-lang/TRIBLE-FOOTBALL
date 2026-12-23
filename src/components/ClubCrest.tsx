import React from 'react';
import { COMPETITIONS, LEAGUES } from '../efootball/leagues';
import { CompetitionId, LeagueId, PlayerCardInfo, TeamData } from '../efootball/types';

function hexFromInt(col: number): string {
  return `#${col.toString(16).padStart(6, '0')}`;
}

export const ClubCrest: React.FC<{
  team: TeamData;
  size?: number;
  className?: string;
}> = ({ team, size = 40, className = '' }) => {
  const c1 = hexFromInt(team.primaryColor);
  const c2 = hexFromInt(team.secondaryColor);
  const accent = team.accentHex || '#ffd900';
  const style = team.crestStyle || 'shield';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      aria-label={`${team.name} crest`}
    >
      <defs>
        <clipPath id={`crest-${team.shortName}-${style}`}>
          {style === 'circle' ? (
            <circle cx="32" cy="32" r="26" />
          ) : style === 'diamond' ? (
            <polygon points="32,4 58,32 32,60 6,32" />
          ) : style === 'banner' ? (
            <path d="M12,6 H52 V40 L32,58 L12,40 Z" />
          ) : (
            <path d="M32,4 L54,11 V32 C54,46 43,55 32,60 C21,55 10,46 10,32 V11 Z" />
          )}
        </clipPath>
      </defs>

      {/* Outer metallic border */}
      {style === 'circle' ? (
        <circle cx="32" cy="32" r="29" fill={accent} stroke="#060d24" strokeWidth="2.5" />
      ) : style === 'diamond' ? (
        <polygon points="32,1 61,32 32,63 3,32" fill={accent} stroke="#060d24" strokeWidth="2.5" />
      ) : style === 'banner' ? (
        <path d="M9,3 H55 V41 L32,61 L9,41 Z" fill={accent} stroke="#060d24" strokeWidth="2.5" />
      ) : (
        <path d="M32,1 L57,9 V32 C57,48 45,57 32,63 C19,57 7,48 7,32 V9 Z" fill={accent} stroke="#060d24" strokeWidth="2.5" />
      )}

      {/* Inner clipped kit motif */}
      <g clipPath={`url(#crest-${team.shortName}-${style})`}>
        <rect x="0" y="0" width="64" height="64" fill={c1} />
        {team.pattern === 'stripes' && (
          <>
            <rect x="14" y="0" width="9" height="64" fill={c2} />
            <rect x="30" y="0" width="9" height="64" fill={c2} />
            <rect x="46" y="0" width="9" height="64" fill={c2} />
          </>
        )}
        {team.pattern === 'halves' && <rect x="32" y="0" width="32" height="64" fill={c2} />}
        {team.pattern === 'hoops' && <rect x="0" y="24" width="64" height="16" fill={c2} />}
        {team.pattern === 'sash' && <polygon points="0,0 16,0 64,48 64,64 48,64 0,16" fill={c2} />}
        <rect x="0" y="0" width="64" height="22" fill="rgba(255,255,255,0.12)" />
        {/* Center monogram ribbon */}
        <rect x="4" y="24" width="56" height="18" fill="rgba(6,13,36,0.82)" />
        <rect x="4" y="24" width="56" height="1.5" fill={accent} />
        <rect x="4" y="40.5" width="56" height="1.5" fill={accent} />
      </g>

      <text
        x="32"
        y="37"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="14"
        fontWeight="900"
        fontFamily="Barlow Condensed, Arial, sans-serif"
      >
        {team.shortName}
      </text>
    </svg>
  );
};

export const LeagueEmblem: React.FC<{
  leagueId?: LeagueId;
  competitionId?: CompetitionId;
  size?: number;
}> = ({ leagueId, competitionId, size = 28 }) => {
  const info = competitionId
    ? COMPETITIONS[competitionId]
    : leagueId
    ? LEAGUES[leagueId]
    : COMPETITIONS.friendly;

  const short = competitionId
    ? competitionId === 'ucl'
      ? 'UCL'
      : competitionId === 'caf'
      ? 'CAF'
      : competitionId === 'afc'
      ? 'AFC'
      : competitionId === 'league'
      ? 'LGE'
      : 'FRI'
    : LEAGUES[leagueId || 'laliga'].shortName;

  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-label={info.name}>
      <polygon
        points="24,2 44,12 40,36 24,46 8,36 4,12"
        fill={info.primaryHex}
        stroke={info.accentHex}
        strokeWidth="3"
      />
      <circle cx="24" cy="20" r="8" fill="none" stroke={info.accentHex} strokeWidth="1.8" opacity="0.7" />
      <text
        x="24"
        y="34"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="11"
        fontWeight="900"
        fontFamily="Barlow Condensed, Arial, sans-serif"
      >
        {short}
      </text>
    </svg>
  );
};

const TIER_BG: Record<PlayerCardInfo['tier'], string> = {
  iconic: 'linear-gradient(150deg, #4c1d95 0%, #be185d 48%, #f59e0b 100%)',
  featured: 'linear-gradient(150deg, #0b1f66 0%, #0284c7 52%, #00e5ff 100%)',
  gold: 'linear-gradient(150deg, #78350f 0%, #d97706 48%, #fde047 100%)',
  silver: 'linear-gradient(150deg, #1e293b 0%, #475569 52%, #cbd5e1 100%)',
};

export const PlayerCard: React.FC<{
  card: PlayerCardInfo;
  team: TeamData;
  selected?: boolean;
  onClick?: () => void;
  compact?: boolean;
}> = ({ card, team, selected = false, onClick, compact = false }) => {
  const isLight = card.tier === 'gold' || card.tier === 'silver';
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative flex flex-col justify-between text-right p-1.5 border-2 transition-transform cursor-pointer shrink-0 overflow-hidden ${
        selected
          ? 'border-[#00f0ff] scale-[1.04] shadow-[0_0_16px_rgba(0,240,255,0.6)]'
          : 'border-white/30 hover:border-[#ffd900]'
      } ${compact ? 'w-[88px] h-[116px]' : 'w-[106px] h-[142px]'}`}
      style={{ background: TIER_BG[card.tier] }}
    >
      <div className="flex items-start justify-between w-full leading-none">
        <div className={isLight ? 'text-[#060d24]' : 'text-white'}>
          <div className={`font-mono-num font-black ${compact ? 'text-xl' : 'text-2xl'}`}>
            {card.rating}
          </div>
          <div className="text-[9px] font-black tracking-wide opacity-90">{card.position}</div>
        </div>
        <ClubCrest team={team} size={compact ? 22 : 26} />
      </div>

      <div className="w-full mt-auto bg-[#060d24]/82 px-1 py-1 border-t border-white/25">
        <div className="text-[10px] font-black text-white truncate text-center uppercase">
          {card.name}
        </div>
        <div className="grid grid-cols-3 gap-x-1 text-[8px] font-mono-num font-bold text-white/90 text-center mt-0.5">
          <span>P {card.pac}</span>
          <span>S {card.sho}</span>
          <span>D {card.dri}</span>
        </div>
      </div>
    </button>
  );
};
