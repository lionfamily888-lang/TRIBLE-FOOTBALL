import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Briefcase,
  Clock,
  Download,
  Eye,
  Home,
  LayoutGrid,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Search,
  Shield,
  Shuffle,
  SlidersHorizontal,
  Target,
  Trophy,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  buildTeamPlayerCards,
  COMPETITIONS,
  FORMATIONS,
  LEAGUE_ORDER,
  LEAGUES,
} from '../efootball/leagues';
import { ensureTournament, resetTournament } from '../efootball/storage';
import {
  getTeamsByLeague,
  pickRandomOpponent,
  TEAM_NAMES,
  TEAMS,
  TRANSFER_MARKET,
} from '../efootball/teams';
import {
  CameraPreset,
  CompetitionId,
  FormationId,
  LeagueId,
  MatchDifficulty,
  MatchDuration,
  MatchSettings,
  QualityMode,
  SavedCareerData,
  TacticStyle,
  TimeOfDay,
} from '../efootball/types';
import { ClubCrest, LeagueEmblem, PlayerCard } from './ClubCrest';
import { JerseyGlyph } from './JerseyGlyph';
import { StorePromoPanel } from './StorePromoPanel';

export interface OnlineUiState {
  connected: boolean;
  roomCode: string;
  waitingQuick: boolean;
  pingMs: number | null;
  error: string;
  isOnline: boolean;
}

interface EfootballMenuProps {
  settings: MatchSettings;
  career: SavedCareerData;
  online: OnlineUiState;
  onChangeSettings: (next: MatchSettings) => void;
  onStartMatch: () => void;
  onStartCompetitionMatch: (comp: CompetitionId, oppTeam: string) => void;
  onStartPenalties: () => void;
  onStartPlayerCareer: () => void;
  onStartGkCareer: () => void;
  onPreviewTimeOfDay: (mode: TimeOfDay) => void;
  onPreviewQuality: (mode: QualityMode) => void;
  onPreviewCamera: (preset: CameraPreset) => void;
  onSaveCustomSquad: (teamName: string, players: string[]) => void;
  onResetCustomSquad: (teamName: string) => void;
  onCreateOnlineRoom: () => void;
  onJoinOnlineRoom: (code: string) => void;
  onQuickOnlineMatch: () => void;
  onLeaveOnlineRoom: () => void;
}

type TribleTab =
  | 'home'
  | 'squad'
  | 'teams'
  | 'tournaments'
  | 'careers'
  | 'online'
  | 'penalties'
  | 'store'
  | 'settings';

const TIME_LABELS: { id: TimeOfDay; label: string }[] = [
  { id: 'night', label: 'ليل' },
  { id: 'sunset', label: 'غروب' },
  { id: 'day', label: 'نهار' },
];

const DURATION_LABELS: { id: MatchDuration; label: string; sub: string }[] = [
  { id: 120, label: '2 د', sub: 'سريع' },
  { id: 180, label: '3 د', sub: 'قياسي' },
  { id: 300, label: '5 د', sub: 'كلاسيكي' },
  { id: 600, label: '10 د', sub: 'كامل' },
];

const DIFF_LABELS: { id: MatchDifficulty; label: string }[] = [
  { id: 'amateur', label: 'سهل' },
  { id: 'pro', label: 'محترف' },
  { id: 'legend', label: 'أسطوري' },
];

const QUALITY_LABELS: { id: QualityMode; label: string }[] = [
  { id: 'auto', label: 'تلقائي' },
  { id: 'high', label: 'عالية' },
  { id: 'medium', label: 'متوسطة' },
  { id: 'lite', label: 'خفيفة' },
];

const CAMERA_LABELS: { id: CameraPreset; label: string }[] = [
  { id: 'broadcast', label: 'تلفزيون' },
  { id: 'dynamic', label: 'ديناميك' },
  { id: 'endline', label: 'خلفية' },
  { id: 'fpv', label: 'منظور أول' },
  { id: 'gk_fpv', label: 'حارس أول' },
];

const TACTIC_LABELS: { id: TacticStyle; label: string }[] = [
  { id: 'possession', label: 'استحواذ' },
  { id: 'counter', label: 'هجوم مرتد' },
  { id: 'pressing', label: 'ضغط عالي' },
];

const TOURNAMENT_IDS: CompetitionId[] = ['ucl', 'caf', 'afc', 'league'];

export const EfootballMenu: React.FC<EfootballMenuProps> = ({
  settings,
  career,
  online,
  onChangeSettings,
  onStartMatch,
  onStartCompetitionMatch,
  onStartPenalties,
  onStartPlayerCareer,
  onStartGkCareer,
  onPreviewTimeOfDay,
  onPreviewQuality,
  onPreviewCamera,
  onSaveCustomSquad,
  onResetCustomSquad,
  onCreateOnlineRoom,
  onJoinOnlineRoom,
  onQuickOnlineMatch,
  onLeaveOnlineRoom,
}) => {
  const [tab, setTab] = useState<TribleTab>('home');
  const [query, setQuery] = useState('');
  const [pickingSide, setPickingSide] = useState<'user' | 'opp'>('user');
  const [leagueFilter, setLeagueFilter] = useState<LeagueId | 'all'>('all');
  const [swapSlot, setSwapSlot] = useState<number | null>(null);
  const [squadSubTab, setSquadSubTab] = useState<'cards' | 'transfers'>('cards');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [transferNotice, setTransferNotice] = useState('');
  const [selectedComp, setSelectedComp] = useState<CompetitionId>('ucl');
  const [, setTourTick] = useState(0);

  const userTeam = TEAMS[settings.userTeam] || TEAMS['Real Madrid'];
  const oppTeam = TEAMS[settings.oppTeam] || TEAMS['Barcelona'];
  const userLeague = LEAGUES[userTeam.league];

  const effectivePlayers = useMemo(() => {
    const saved = career.customSquads?.[userTeam.name];
    return saved && saved.length === 11 ? saved : userTeam.players;
  }, [career.customSquads, userTeam.name, userTeam.players]);

  const effectiveUserTeam = useMemo(
    () => ({ ...userTeam, players: effectivePlayers }),
    [userTeam, effectivePlayers]
  );

  const baseCards = useMemo(
    () => buildTeamPlayerCards(effectiveUserTeam, settings.formation),
    [effectiveUserTeam, settings.formation]
  );

  const orderedCards = useMemo(() => {
    const order =
      settings.lineupOrder && settings.lineupOrder.length === 11
        ? settings.lineupOrder
        : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    return order.map((srcIdx, slotIdx) => ({
      ...baseCards[srcIdx]!,
      slotIndex: slotIdx,
      position: FORMATIONS[settings.formation].positions[slotIdx]?.pos || baseCards[srcIdx]?.position || 'MF',
    }));
  }, [baseCards, settings.lineupOrder, settings.formation]);

  const hasCustomSquad = Boolean(career.customSquads?.[userTeam.name]?.length === 11);

  const handleSignTransfer = (playerName: string) => {
    const slot = swapSlot ?? 9; // Replace selected slot or striker slot #9 by default
    const order =
      settings.lineupOrder && settings.lineupOrder.length === 11
        ? settings.lineupOrder
        : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const targetSrcIdx = order[slot] ?? slot;
    const nextPlayers = [...effectivePlayers];
    nextPlayers[targetSrcIdx] = playerName;
    onSaveCustomSquad(userTeam.name, nextPlayers);
    onChangeSettings({ ...settings, customSquad: nextPlayers });
    setTransferNotice(`تم التعاقد مع ${playerName} في مركز ${slot + 1}!`);
    window.setTimeout(() => setTransferNotice(''), 2500);
  };

  const filteredTeams = useMemo(() => {
    const base = leagueFilter === 'all' ? TEAM_NAMES : getTeamsByLeague(leagueFilter);
    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter((name) => {
      const t = TEAMS[name];
      return (
        t.name.toLowerCase().includes(q) ||
        t.arabicName.toLowerCase().includes(q) ||
        t.shortName.toLowerCase().includes(q) ||
        t.managerAr.toLowerCase().includes(q)
      );
    });
  }, [query, leagueFilter]);

  const tournamentState = useMemo(
    () => ensureTournament(selectedComp, settings.userTeam),
    [selectedComp, settings.userTeam, career.played]
  );

  const handleSelectTeam = (teamName: string) => {
    if (pickingSide === 'user') {
      const nextOpp = settings.oppTeam === teamName ? pickRandomOpponent(teamName) : settings.oppTeam;
      onChangeSettings({
        ...settings,
        userTeam: teamName,
        oppTeam: nextOpp,
        lineupOrder: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
        customSquad:
          career.customSquads?.[teamName]?.length === 11
            ? career.customSquads[teamName]
            : undefined,
      });
    } else {
      if (teamName === settings.userTeam) return;
      onChangeSettings({ ...settings, oppTeam: teamName });
    }
  };

  const handleSwapCard = (slotIdx: number) => {
    if (swapSlot === null) {
      setSwapSlot(slotIdx);
      return;
    }
    if (swapSlot === slotIdx) {
      setSwapSlot(null);
      return;
    }
    const nextOrder = [
      ...(settings.lineupOrder?.length === 11
        ? settings.lineupOrder
        : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]),
    ];
    const tmp = nextOrder[swapSlot];
    nextOrder[swapSlot] = nextOrder[slotIdx];
    nextOrder[slotIdx] = tmp;
    onChangeSettings({ ...settings, lineupOrder: nextOrder });
    setSwapSlot(null);
  };

  const handlePlayTournamentMatch = () => {
    const rivals = tournamentState.rows
      .map((r) => r.team)
      .filter((n) => n !== settings.userTeam);
    const nextOpp =
      rivals[(tournamentState.matchday - 1) % Math.max(1, rivals.length)] ||
      pickRandomOpponent(settings.userTeam);
    onStartCompetitionMatch(selectedComp, nextOpp);
  };

  const durationLabel = DURATION_LABELS.find((d) => d.id === settings.duration)?.label || '3 د';
  const diffLabel = DIFF_LABELS.find((d) => d.id === settings.difficulty)?.label || 'محترف';
  const timeLabel = TIME_LABELS.find((t) => t.id === settings.timeOfDay)?.label || 'ليل';

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-20 flex flex-col overflow-hidden text-white"
      style={{
        background:
          'linear-gradient(120deg, rgba(4,10,29,0.90) 0%, rgba(11,26,74,0.72) 48%, rgba(4,10,29,0.94) 100%)',
      }}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(-22deg, transparent, transparent 54px, #00e5ff 54px, #00e5ff 56px)',
        }}
      />

      {/* Top PES Horizontal Tab Navigation Bar */}
      <header className="relative z-10 flex items-center justify-between gap-2 px-2.5 sm:px-5 h-12 sm:h-14 border-b border-white/15 bg-[#060d24]/95 shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div
            className="px-2.5 sm:px-3.5 py-1 bg-[#ffd900] text-[#060d24] font-black text-xs sm:text-base leading-none shrink-0"
            style={{ transform: 'skewX(-12deg)' }}
          >
            <span className="inline-block" style={{ transform: 'skewX(12deg)' }}>
              Trible Football
            </span>
          </div>

          <nav className="flex items-center gap-0.5 sm:gap-1 overflow-x-auto no-scrollbar">
            {[
              { id: 'home' as TribleTab, label: 'الرئيسية', icon: Home },
              { id: 'squad' as TribleTab, label: 'التشكيلة', icon: LayoutGrid },
              { id: 'teams' as TribleTab, label: `الفرق (${TEAM_NAMES.length})`, icon: Shield },
              { id: 'tournaments' as TribleTab, label: 'البطولات', icon: Trophy },
              { id: 'careers' as TribleTab, label: 'المهن', icon: Briefcase },
              { id: 'online' as TribleTab, label: 'أونلاين', icon: Wifi },
              { id: 'penalties' as TribleTab, label: 'ضربات الجزاء', icon: Target },
              { id: 'store' as TribleTab, label: 'المتجر والشرح', icon: Download },
              { id: 'settings' as TribleTab, label: 'الإعدادات', icon: SlidersHorizontal },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex items-center gap-1 px-2 sm:px-2.5 h-9 sm:h-10 text-[10px] sm:text-xs font-extrabold border-b-2 transition-colors whitespace-nowrap cursor-pointer shrink-0 ${
                    active
                      ? 'border-[#ffd900] text-[#ffd900] bg-[#1532b8]/45'
                      : 'border-transparent text-white/75 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon size={13} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <a
            href="/trible-football-project.zip"
            download="trible-football-project.zip"
            className="flex items-center gap-1 px-2 py-1.5 text-[11px] font-black border border-[#10b981] bg-[#064e3b]/85 hover:bg-[#059669] text-[#6ee7b7] hover:text-white cursor-pointer"
            title="تحميل ملف اللعبة الكامل ZIP"
          >
            <Download size={13} />
            <span className="hidden sm:inline">ملف ZIP</span>
          </a>

          <button
            type="button"
            onClick={() =>
              onChangeSettings({ ...settings, commentatorVoice: !settings.commentatorVoice })
            }
            className={`flex items-center gap-1 px-2 py-1.5 text-[11px] font-bold border transition-colors cursor-pointer ${
              settings.commentatorVoice
                ? 'bg-[#1532b8] border-[#00e5ff]/75 text-white'
                : 'bg-[#0a1538] border-white/20 text-white/55'
            }`}
          >
            {settings.commentatorVoice ? <Mic size={13} /> : <MicOff size={13} />}
            <span className="hidden lg:inline">فارس عوض</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeSettings({ ...settings, muted: !settings.muted })}
            className="p-1.5 bg-[#0a1538] border border-white/20 hover:border-[#ffd900] cursor-pointer"
          >
            {settings.muted ? (
              <VolumeX size={14} className="text-white/55" />
            ) : (
              <Volume2 size={14} className="text-[#ffd900]" />
            )}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 min-h-0 flex items-stretch p-2 sm:p-3.5 overflow-hidden">
        {/* HOME HUB */}
        {tab === 'home' && (
          <div className="w-full h-full grid grid-cols-12 gap-2.5 sm:gap-3.5 min-h-0">
            <div className="col-span-7 h-full flex flex-col justify-between border-2 border-[#ffd900]/75 bg-[#060d24]/88 p-3 sm:p-5 overflow-hidden">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <LeagueEmblem leagueId={userTeam.league} size={26} />
                  <span className="text-xs sm:text-sm font-extrabold text-white/90 truncate">
                    {userLeague.arabicName} · 7 دوريات · ملعب عملاق
                  </span>
                </div>
                <span className="hidden sm:inline font-mono-num text-[11px] font-bold text-[#00e5ff] shrink-0">
                  {settings.formation} · {durationLabel} · {diffLabel}
                </span>
              </div>

              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-5 my-auto py-2">
                <button
                  type="button"
                  onClick={() => {
                    setPickingSide('user');
                    setTab('teams');
                  }}
                  className="flex flex-col items-center gap-1 p-2 hover:bg-white/5 border border-transparent hover:border-[#ffd900]/50 transition-colors cursor-pointer min-w-0"
                >
                  <div className="flex items-center gap-2">
                    <ClubCrest team={userTeam} size={46} />
                    <JerseyGlyph team={userTeam} size={56} />
                  </div>
                  <div className="text-sm sm:text-xl font-black truncate w-full text-center">
                    {userTeam.arabicName}
                  </div>
                  <div className="text-[10px] text-white/75 font-bold truncate">
                    المدرب: {userTeam.managerAr}
                  </div>
                  <span className="px-2 py-0.5 bg-[#ffd900] text-[#060d24] font-mono-num text-xs font-black">
                    OVR {userTeam.rating}
                  </span>
                </button>

                <div className="flex flex-col items-center">
                  <div className="font-mono-num text-2xl sm:text-4xl font-black italic text-[#ffd900] leading-none">
                    VS
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeSettings({
                        ...settings,
                        oppTeam: pickRandomOpponent(settings.userTeam),
                      })
                    }
                    className="mt-2 flex items-center gap-1 px-2 py-1 bg-[#1532b8]/85 hover:bg-[#1e40db] border border-white/20 text-[10px] font-bold cursor-pointer"
                  >
                    <Shuffle size={12} />
                    <span>عشوائي</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setPickingSide('opp');
                    setTab('teams');
                  }}
                  className="flex flex-col items-center gap-1 p-2 hover:bg-white/5 border border-transparent hover:border-[#00e5ff]/50 transition-colors cursor-pointer min-w-0"
                >
                  <div className="flex items-center gap-2">
                    <JerseyGlyph team={oppTeam} size={56} />
                    <ClubCrest team={oppTeam} size={46} />
                  </div>
                  <div className="text-sm sm:text-xl font-black truncate w-full text-center">
                    {oppTeam.arabicName}
                  </div>
                  <div className="text-[10px] text-white/75 font-bold truncate">
                    المدرب: {oppTeam.managerAr}
                  </div>
                  <span className="px-2 py-0.5 bg-white/15 text-white font-mono-num text-xs font-bold">
                    OVR {oppTeam.rating}
                  </span>
                </button>
              </div>

              <div className="flex items-center justify-between text-[11px] text-white/75 font-bold">
                <span>أسماء فوق اللاعبين · حراس أذكياء · تعليق فارس عوض</span>
                <span className="text-[#ffd900]">
                  انتصارات: {career.wins} · بطولات: {career.pro.managerTrophies}
                </span>
              </div>
            </div>

            <div className="col-span-5 h-full grid grid-rows-4 gap-2 min-h-0">
              <button
                type="button"
                onClick={() => setTab('squad')}
                className="flex items-center justify-between px-3 sm:px-4 border-2 border-[#00e5ff]/75 bg-[#0b275c]/90 hover:border-[#ffd900] text-right cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-sm sm:text-base font-black text-[#00e5ff]">
                    التشكيلة والكروت والخطة
                  </div>
                  <div className="text-[10px] text-white/80 font-bold truncate">
                    {settings.formation} · {TACTIC_LABELS.find((t) => t.id === settings.tactic)?.label}
                  </div>
                </div>
                <LayoutGrid size={22} className="text-[#00e5ff] shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => setTab('tournaments')}
                className="flex items-center justify-between px-3 sm:px-4 border border-[#ffd900]/65 bg-[#0d1f52]/90 hover:border-[#ffd900] text-right cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-sm sm:text-base font-black text-[#ffd900]">
                    البطولات القارية والمحلية
                  </div>
                  <div className="text-[10px] text-white/80 font-bold truncate">
                    أبطال أوروبا · أفريقيا · آسيا · الدوري
                  </div>
                </div>
                <Trophy size={22} className="text-[#ffd900] shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => setTab('careers')}
                className="flex items-center justify-between px-3 sm:px-4 border border-white/25 bg-[#0a1538]/90 hover:border-[#00e5ff] text-right cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-sm sm:text-base font-black text-white">
                    المهن (منظور أول)
                  </div>
                  <div className="text-[10px] text-white/75 font-bold truncate">
                    مدرب · لاعب (FPV) · حارس مرمى (GK FPV)
                  </div>
                </div>
                <Eye size={22} className="text-[#00e5ff] shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => setTab('penalties')}
                className="flex items-center justify-between px-3 sm:px-4 border border-white/20 bg-[#081331]/90 hover:border-[#ffd900] text-right cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-sm sm:text-base font-black text-white">ضربات الجزاء</div>
                  <div className="text-[10px] text-white/75 font-bold truncate">
                    ركلات ترجيح كاملة (5 جولات + حسم)
                  </div>
                </div>
                <Target size={22} className="text-[#ffd900] shrink-0" />
              </button>
            </div>
          </div>
        )}

        {/* SQUAD, FORMATION, MANAGER & PLAYER CARDS */}
        {tab === 'squad' && (
          <div className="w-full h-full grid grid-cols-12 gap-2.5 min-h-0">
            {/* Interactive 2D Pitch Formation Board */}
            <div className="col-span-6 h-full border-2 border-[#00e5ff]/60 bg-[#0b3d20] relative overflow-hidden p-2 flex flex-col">
              <div className="absolute inset-2 border border-white/35 pointer-events-none" />
              <div className="absolute inset-y-2 left-1/2 w-px bg-white/35 pointer-events-none" />
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full border border-white/35 pointer-events-none" />

              {FORMATIONS[settings.formation].positions.map((pos, idx) => {
                const card = orderedCards[idx];
                const leftPct = Math.min(92, Math.max(8, (pos.rx + 1) * 52 + 4));
                const topPct = Math.min(90, Math.max(10, (pos.rz + 1) * 44 + 6));
                const isSelected = swapSlot === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSwapCard(idx)}
                    style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer transition-transform ${
                      isSelected ? 'scale-115 z-20' : 'hover:scale-105 z-10'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center font-mono-num text-xs font-black border-2 shadow-md ${
                        isSelected
                          ? 'bg-[#00f0ff] text-[#060d24] border-white'
                          : idx === 0
                          ? 'bg-[#10b981] text-[#060d24] border-[#ffd900]'
                          : 'bg-[#060d24] text-[#ffd900] border-[#ffd900]'
                      }`}
                    >
                      {card?.rating || 80}
                    </div>
                    <div className="mt-0.5 px-1.5 py-px bg-[#060d24]/92 border border-white/30 text-[8px] sm:text-[9px] font-black text-white whitespace-nowrap">
                      {card?.name}
                    </div>
                  </button>
                );
              })}

              <div className="relative z-20 mt-auto self-start bg-[#060d24]/88 border border-white/25 px-2 py-0.5 text-[10px] font-bold text-[#ffd900]">
                {swapSlot === null
                  ? 'اضغط على لاعبين للتبديل بينهما'
                  : `اختر البديل لـ ${orderedCards[swapSlot]?.name}`}
              </div>
            </div>

            {/* Right: Manager + Tactics + Formation + Player Cards Deck */}
            <div className="col-span-6 h-full flex flex-col gap-2 min-h-0 overflow-hidden">
              <div className="flex items-center justify-between gap-2 p-2.5 border border-[#ffd900]/60 bg-[#060d24]/92 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <ClubCrest team={userTeam} size={42} />
                  <div className="min-w-0">
                    <div className="text-[10px] text-[#00e5ff] font-bold">المدرب</div>
                    <div className="text-sm font-black truncate">{userTeam.managerAr}</div>
                    <div className="text-[10px] text-white/65 truncate">{userTeam.manager}</div>
                  </div>
                </div>
                <div className="flex flex-col gap-1 items-end">
                  <div className="flex gap-1">
                    {(['4-3-3', '4-4-2', '4-2-3-1', '3-5-2'] as FormationId[]).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => onChangeSettings({ ...settings, formation: f })}
                        className={`px-1.5 py-1 text-[10px] font-mono-num font-black border cursor-pointer ${
                          settings.formation === f
                            ? 'bg-[#ffd900] text-[#060d24] border-[#ffd900]'
                            : 'bg-[#0a1538] text-white/80 border-white/20'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-1">
                    {TACTIC_LABELS.map((tac) => (
                      <button
                        key={tac.id}
                        type="button"
                        onClick={() => onChangeSettings({ ...settings, tactic: tac.id })}
                        className={`px-2 py-0.5 text-[10px] font-bold border cursor-pointer ${
                          settings.tactic === tac.id
                            ? 'bg-[#1532b8] border-[#00e5ff] text-[#00e5ff]'
                            : 'bg-[#0a1538] border-white/15 text-white/75'
                        }`}
                      >
                        {tac.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex-1 min-h-0 border border-white/15 bg-[#060d24]/92 p-2.5 flex flex-col gap-1.5 overflow-hidden">
                <div className="flex items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setSquadSubTab('cards')}
                      className={`px-2 py-1 text-[10px] font-black border cursor-pointer ${
                        squadSubTab === 'cards'
                          ? 'bg-[#ffd900] text-[#060d24] border-[#ffd900]'
                          : 'bg-[#0a1538] text-white/75 border-white/20'
                      }`}
                    >
                      كروت الفريق
                    </button>
                    <button
                      type="button"
                      onClick={() => setSquadSubTab('transfers')}
                      className={`flex items-center gap-1 px-2 py-1 text-[10px] font-black border cursor-pointer ${
                        squadSubTab === 'transfers'
                          ? 'bg-[#00e5ff] text-[#060d24] border-[#00e5ff]'
                          : 'bg-[#0a1538] text-[#00e5ff] border-[#00e5ff]/45'
                      }`}
                    >
                      <ArrowLeftRight size={11} />
                      <span>الانتقالات الجديدة</span>
                    </button>
                  </div>

                  {hasCustomSquad && (
                    <button
                      type="button"
                      onClick={() => {
                        onResetCustomSquad(userTeam.name);
                        onChangeSettings({ ...settings, customSquad: undefined });
                      }}
                      className="flex items-center gap-1 px-1.5 py-0.5 text-[9px] font-bold bg-[#0a1538] border border-white/25 text-white/80 hover:border-[#ff4d6d] cursor-pointer"
                    >
                      <RotateCcw size={10} />
                      <span>إعادة الأصلي</span>
                    </button>
                  )}
                </div>

                {squadSubTab === 'cards' ? (
                  <div className="flex-1 min-h-0 overflow-x-auto overflow-y-hidden flex items-center gap-2 pb-1">
                    {orderedCards.map((card, i) => (
                      <PlayerCard
                        key={`${card.name}-${i}`}
                        card={card}
                        team={effectiveUserTeam}
                        selected={swapSlot === i}
                        onClick={() => handleSwapCard(i)}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="flex-1 min-h-0 flex flex-col gap-1.5 overflow-hidden">
                    <div className="flex items-center justify-between text-[10px] font-bold text-white/80 shrink-0">
                      <span>
                        {swapSlot !== null
                          ? `سيحل محل: ${orderedCards[swapSlot]?.name}`
                          : 'اختر لاعباً من الملعب ثم اضغط «تعاقد»'}
                      </span>
                      {transferNotice && (
                        <span className="text-[#6ee7b7] font-black">{transferNotice}</span>
                      )}
                    </div>
                    <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-2 gap-1.5 pl-0.5">
                      {TRANSFER_MARKET.map((tp) => (
                        <div
                          key={tp.id}
                          className="flex items-center justify-between gap-1.5 p-1.5 bg-[#0a1538] border border-white/15"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1">
                              <span className="px-1 bg-[#ffd900] text-[#060d24] font-mono-num text-[9px] font-black">
                                {tp.rating}
                              </span>
                              <span className="text-[11px] font-black text-white truncate">
                                {tp.name}
                              </span>
                            </div>
                            <div className="text-[9px] text-white/65 truncate">
                              {tp.fromClub} ← {tp.toClub} · {tp.feeLabel}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleSignTransfer(tp.name)}
                            className="px-2 py-1 bg-[#10b981] hover:bg-[#34d399] text-[#060d24] text-[10px] font-black cursor-pointer shrink-0"
                          >
                            تعاقد
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TEAMS & 7 LEAGUES TAB */}
        {tab === 'teams' && (
          <div className="w-full h-full flex flex-col border border-white/20 bg-[#060d24]/92 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-white/15 bg-[#0a1538] shrink-0">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPickingSide('user')}
                  className={`px-2.5 py-1 text-xs font-extrabold border cursor-pointer ${
                    pickingSide === 'user'
                      ? 'bg-[#ffd900] text-[#060d24] border-[#ffd900]'
                      : 'bg-[#060d24] text-white/75 border-white/20'
                  }`}
                >
                  فريقك: {userTeam.arabicName}
                </button>
                <button
                  type="button"
                  onClick={() => setPickingSide('opp')}
                  className={`px-2.5 py-1 text-xs font-extrabold border cursor-pointer ${
                    pickingSide === 'opp'
                      ? 'bg-[#00e5ff] text-[#060d24] border-[#00e5ff]'
                      : 'bg-[#060d24] text-white/75 border-white/20'
                  }`}
                >
                  المنافس: {oppTeam.arabicName}
                </button>
              </div>

              <div className="relative flex-1 min-w-[140px] max-w-[220px]">
                <Search
                  size={13}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-white/45 pointer-events-none"
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="ابحث عن نادي أو مدرب..."
                  className="w-full bg-[#060d24] border border-white/25 pr-7 pl-2 py-1 text-xs text-white outline-none focus:border-[#ffd900]"
                />
              </div>
            </div>

            {/* League Emblem Filter Bar */}
            <div className="flex items-center gap-1 px-2.5 py-1.5 bg-[#081331] border-b border-white/10 overflow-x-auto no-scrollbar shrink-0">
              <button
                type="button"
                onClick={() => setLeagueFilter('all')}
                className={`px-2.5 py-1 text-[11px] font-bold border whitespace-nowrap cursor-pointer ${
                  leagueFilter === 'all'
                    ? 'bg-[#1532b8] border-[#ffd900] text-[#ffd900]'
                    : 'bg-[#060d24] border-white/15 text-white/75'
                }`}
              >
                الكل ({TEAM_NAMES.length})
              </button>
              {LEAGUE_ORDER.map((lid) => {
                const l = LEAGUES[lid];
                return (
                  <button
                    key={lid}
                    type="button"
                    onClick={() => setLeagueFilter(lid)}
                    className={`flex items-center gap-1 px-2 py-1 text-[11px] font-bold border whitespace-nowrap cursor-pointer shrink-0 ${
                      leagueFilter === lid
                        ? 'bg-[#1532b8] border-[#00e5ff] text-white'
                        : 'bg-[#060d24] border-white/15 text-white/75'
                    }`}
                  >
                    <LeagueEmblem leagueId={lid} size={18} />
                    <span>{l.arabicName}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-2.5 grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-7 gap-2 content-start">
              {filteredTeams.map((name) => {
                const t = TEAMS[name];
                const isUser = settings.userTeam === name;
                const isOpp = settings.oppTeam === name;
                const isDisabled = pickingSide === 'opp' && isUser;
                return (
                  <button
                    key={name}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => handleSelectTeam(name)}
                    className={`flex flex-col items-center p-2 border text-center transition-colors cursor-pointer ${
                      isUser
                        ? 'bg-[#1532b8] border-[#ffd900]'
                        : isOpp
                        ? 'bg-[#0e3f52] border-[#00e5ff]'
                        : 'bg-[#0a1538]/90 border-white/12 hover:border-white/45'
                    } ${isDisabled ? 'opacity-40 cursor-not-allowed' : ''}`}
                  >
                    <ClubCrest team={t} size={36} />
                    <div className="mt-1 text-[11px] font-black truncate w-full">{t.arabicName}</div>
                    <div className="text-[9px] text-white/65 truncate w-full">{t.managerAr}</div>
                    <div className="mt-0.5 flex items-center gap-1 text-[10px] font-mono-num">
                      <span className="text-white/65">{t.shortName}</span>
                      <span className="text-[#ffd900] font-black">{t.rating}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* TOURNAMENTS (UCL / CAF / AFC / LEAGUE) */}
        {tab === 'tournaments' && (
          <div className="w-full h-full grid grid-cols-12 gap-2.5 min-h-0">
            <div className="col-span-4 h-full flex flex-col gap-2 min-h-0">
              {TOURNAMENT_IDS.map((cid) => {
                const c = COMPETITIONS[cid];
                const active = selectedComp === cid;
                return (
                  <button
                    key={cid}
                    type="button"
                    onClick={() => setSelectedComp(cid)}
                    className={`flex-1 flex items-center gap-3 px-3 border-2 text-right cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#1532b8] border-[#ffd900]'
                        : 'bg-[#060d24]/90 border-white/15 hover:border-white/40'
                    }`}
                  >
                    <LeagueEmblem competitionId={cid} size={36} />
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-black text-white truncate">
                        {c.arabicName}
                      </div>
                      <div className="text-[10px] text-[#00e5ff] font-bold truncate">{c.name}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="col-span-8 h-full border border-[#ffd900]/65 bg-[#060d24]/94 flex flex-col overflow-hidden">
              <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#0a1538] border-b border-white/15 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <LeagueEmblem competitionId={selectedComp} size={28} />
                  <div className="min-w-0">
                    <div className="text-sm font-black text-[#ffd900] truncate">
                      {COMPETITIONS[selectedComp].arabicName}
                    </div>
                    <div className="text-[10px] text-white/75 font-bold">
                      {tournamentState.champion
                        ? `البطل: ${TEAMS[tournamentState.champion]?.arabicName || tournamentState.champion}`
                        : `الجولة ${tournamentState.matchday}`}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      resetTournament(selectedComp, settings.userTeam);
                      setTourTick((v) => v + 1);
                    }}
                    className="p-1.5 bg-[#060d24] border border-white/25 hover:border-[#ff4d6d] cursor-pointer"
                    title="إعادة البطولة"
                  >
                    <RotateCcw size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={handlePlayTournamentMatch}
                    className="px-4 py-1.5 bg-[#ffd900] hover:bg-[#ffe338] text-[#060d24] font-black text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <Play size={14} fill="#060d24" />
                    <span>العب الجولة</span>
                  </button>
                </div>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto">
                <table className="w-full text-[11px] sm:text-xs text-right">
                  <thead className="bg-[#081331] text-white/70 sticky top-0">
                    <tr>
                      <th className="py-1.5 px-2">#</th>
                      <th className="py-1.5 px-2">النادي</th>
                      <th className="py-1.5 px-1 text-center">ل</th>
                      <th className="py-1.5 px-1 text-center">ف</th>
                      <th className="py-1.5 px-1 text-center">ت</th>
                      <th className="py-1.5 px-1 text-center">خ</th>
                      <th className="py-1.5 px-1 text-center">فارق</th>
                      <th className="py-1.5 px-2 text-center text-[#ffd900]">نقاط</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tournamentState.rows.map((row, idx) => {
                      const rt = TEAMS[row.team];
                      const isMine = row.team === settings.userTeam;
                      return (
                        <tr
                          key={row.team}
                          className={`border-b border-white/10 ${
                            isMine ? 'bg-[#1532b8]/55 font-black' : ''
                          }`}
                        >
                          <td className="py-1.5 px-2 font-mono-num">{idx + 1}</td>
                          <td className="py-1.5 px-2">
                            <div className="flex items-center gap-1.5">
                              {rt && <ClubCrest team={rt} size={20} />}
                              <span className="truncate">{rt?.arabicName || row.team}</span>
                            </div>
                          </td>
                          <td className="py-1.5 px-1 text-center font-mono-num">{row.played}</td>
                          <td className="py-1.5 px-1 text-center font-mono-num">{row.won}</td>
                          <td className="py-1.5 px-1 text-center font-mono-num">{row.drawn}</td>
                          <td className="py-1.5 px-1 text-center font-mono-num">{row.lost}</td>
                          <td className="py-1.5 px-1 text-center font-mono-num">{row.gf - row.ga}</td>
                          <td className="py-1.5 px-2 text-center font-mono-num text-[#ffd900] font-black">
                            {row.pts}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* CAREERS (MANAGER / PLAYER FPV / GOALKEEPER FPV) */}
        {tab === 'careers' && (
          <div className="w-full h-full grid grid-cols-3 gap-2.5 sm:gap-3.5 min-h-0">
            {/* Manager Career */}
            <div className="border-2 border-[#ffd900]/75 bg-[#060d24]/92 p-3 sm:p-4 flex flex-col justify-between">
              <div>
                <div className="text-[10px] font-bold text-[#ffd900]">MANAGER CAREER</div>
                <h3 className="text-base sm:text-xl font-black mt-0.5">مهنة مدرب</h3>
                <div className="flex items-center gap-2 mt-3 p-2 bg-[#0a1538] border border-white/15">
                  <ClubCrest team={userTeam} size={36} />
                  <div className="min-w-0">
                    <div className="text-xs font-black truncate">{userTeam.managerAr}</div>
                    <div className="text-[10px] text-white/70 truncate">
                      {userTeam.arabicName} · {settings.formation}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1.5 mt-3 text-center text-xs font-mono-num">
                  <div className="p-2 bg-[#0a1538] border border-white/10">
                    <div className="text-lg font-black text-[#ffd900]">
                      {career.pro.managerRating}
                    </div>
                    <div className="text-[10px] text-white/65">تقييم المدرب</div>
                  </div>
                  <div className="p-2 bg-[#0a1538] border border-white/10">
                    <div className="text-lg font-black text-[#00e5ff]">
                      {career.pro.managerTrophies}
                    </div>
                    <div className="text-[10px] text-white/65">البطولات</div>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handlePlayTournamentMatch}
                className="w-full py-2.5 bg-[#ffd900] text-[#060d24] font-black text-sm cursor-pointer"
              >
                ابدأ مباراة كمدرب
              </button>
            </div>

            {/* Player Career (First-Person Camera!) */}
            <div className="border-2 border-[#00e5ff]/85 bg-[#061838]/92 p-3 sm:p-4 flex flex-col justify-between">
              <div>
                <div className="text-[10px] font-bold text-[#00e5ff]">PLAYER CAREER · FPV</div>
                <h3 className="text-base sm:text-xl font-black mt-0.5">مهنة لاعب (منظور أول)</h3>
                <p className="text-[11px] text-white/80 mt-2 leading-relaxed">
                  العب بكاميرا من عيون اللاعب مباشرة داخل الملعب وسجّل الأهداف لرفع التقييم.
                </p>
                <div className="grid grid-cols-2 gap-1.5 mt-3 text-center text-xs font-mono-num">
                  <div className="p-2 bg-[#060d24] border border-white/15">
                    <div className="text-lg font-black text-[#00e5ff]">
                      {career.pro.playerRating}
                    </div>
                    <div className="text-[10px] text-white/65">OVR اللاعب</div>
                  </div>
                  <div className="p-2 bg-[#060d24] border border-white/15">
                    <div className="text-lg font-black text-[#ffd900]">
                      {career.pro.playerGoals}
                    </div>
                    <div className="text-[10px] text-white/65">الأهداف</div>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onStartPlayerCareer}
                className="w-full py-2.5 bg-[#00e5ff] text-[#060d24] font-black text-sm cursor-pointer"
              >
                ابدأ منظور اللاعب الأول
              </button>
            </div>

            {/* Goalkeeper Career (First-Person GK Camera!) */}
            <div className="border-2 border-[#10b981]/85 bg-[#06241c]/92 p-3 sm:p-4 flex flex-col justify-between">
              <div>
                <div className="text-[10px] font-bold text-[#10b981]">GK CAREER · FPV</div>
                <h3 className="text-base sm:text-xl font-black mt-0.5">مهنة حارس (منظور أول)</h3>
                <p className="text-[11px] text-white/80 mt-2 leading-relaxed">
                  قف داخل المرمى بكاميرا الحارس، اقرأ تسديدات المهاجمين وارتمِ يمين أو يسار للتصدي!
                </p>
                <div className="grid grid-cols-2 gap-1.5 mt-3 text-center text-xs font-mono-num">
                  <div className="p-2 bg-[#060d24] border border-white/15">
                    <div className="text-lg font-black text-[#10b981]">{career.pro.gkRating}</div>
                    <div className="text-[10px] text-white/65">OVR الحارس</div>
                  </div>
                  <div className="p-2 bg-[#060d24] border border-white/15">
                    <div className="text-lg font-black text-[#ffd900]">{career.pro.gkSaves}</div>
                    <div className="text-[10px] text-white/65">التصديات</div>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onStartGkCareer}
                className="w-full py-2.5 bg-[#10b981] text-[#060d24] font-black text-sm cursor-pointer"
              >
                ابدأ مهنة الحارس
              </button>
            </div>
          </div>
        )}

        {/* DEDICATED PENALTY SHOOTOUT TAB */}
        {tab === 'penalties' && (
          <div className="w-full h-full grid grid-cols-12 gap-3 min-h-0">
            <div className="col-span-7 border-2 border-[#00e5ff] bg-[#060d24]/92 p-4 sm:p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-[#00e5ff]">PENALTY SHOOTOUT</div>
                  <h2 className="text-xl sm:text-3xl font-black text-[#ffd900]">
                    بطولة ضربات الجزاء
                  </h2>
                </div>
                <Target size={32} className="text-[#ffd900]" />
              </div>

              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 my-auto">
                <div className="flex flex-col items-center gap-1.5 p-2 bg-[#0a1538] border border-white/15">
                  <ClubCrest team={userTeam} size={54} />
                  <span className="text-sm sm:text-base font-black">{userTeam.arabicName}</span>
                </div>
                <div className="font-mono-num text-3xl font-black italic text-[#ffd900]">VS</div>
                <div className="flex flex-col items-center gap-1.5 p-2 bg-[#0a1538] border border-white/15">
                  <ClubCrest team={oppTeam} size={54} />
                  <span className="text-sm sm:text-base font-black">{oppTeam.arabicName}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={onStartPenalties}
                className="w-full py-3 bg-[#ffd900] hover:bg-[#ffe338] text-[#060d24] font-black text-base sm:text-xl flex items-center justify-center gap-2 cursor-pointer"
              >
                <Target size={20} />
                <span>ابدأ ضربات الجزاء الآن</span>
              </button>
            </div>

            <div className="col-span-5 border border-white/20 bg-[#081331]/92 p-4 flex flex-col justify-between gap-2">
              <h3 className="text-sm font-black text-[#ffd900]">طريقة اللعب</h3>
              <ul className="text-xs text-white/85 flex flex-col gap-2 leading-relaxed font-semibold">
                <li>1. خمس ركلات لكل فريق مع حسم ذهبي عند التعادل.</li>
                <li>2. اختر الزاوية واضغط مطولاً لضبط قوة التسديدة.</li>
                <li>3. في دور الحراسة اختر اتجاه الارتماء قبل التسديد.</li>
              </ul>
              <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-white/15">
                {TIME_LABELS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      onChangeSettings({ ...settings, timeOfDay: t.id });
                      onPreviewTimeOfDay(t.id);
                    }}
                    className={`py-1.5 text-xs font-bold border cursor-pointer ${
                      settings.timeOfDay === t.id
                        ? 'bg-[#1532b8] border-[#ffd900] text-[#ffd900]'
                        : 'bg-[#060d24] border-white/15 text-white/75'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* REAL WEBSOCKET ONLINE MULTIPLAYER TAB */}
        {tab === 'online' && (
          <div className="w-full h-full grid grid-cols-12 gap-3 min-h-0">
            <div className="col-span-7 border-2 border-[#00e5ff] bg-[#060d24]/94 p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-bold text-[#00e5ff]">ONLINE MULTIPLAYER · 1v1</div>
                  <h2 className="text-xl sm:text-2xl font-black text-[#ffd900]">
                    مباراة أونلاين مالتي بلاير
                  </h2>
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-1 border border-white/20 bg-[#0a1538] text-[11px] font-bold">
                  {online.isOnline ? (
                    <Wifi size={14} className="text-[#10b981]" />
                  ) : (
                    <WifiOff size={14} className="text-[#f59e0b]" />
                  )}
                  <span className="font-mono-num">
                    {online.isOnline
                      ? online.pingMs !== null
                        ? `${online.pingMs} ms`
                        : online.connected
                        ? 'متصل بالسيرفر'
                        : 'جاهز للاتصال'
                      : 'بدون إنترنت'}
                  </span>
                </div>
              </div>

              {online.roomCode ? (
                <div className="my-auto flex flex-col items-center gap-3 p-4 bg-[#0a1538] border-2 border-[#ffd900]">
                  <div className="text-xs font-bold text-white/80">
                    {online.waitingQuick
                      ? 'جاري البحث عن منافس متاح...'
                      : 'شارك كود الغرفة مع صديقك للانضمام'}
                  </div>
                  <div className="font-mono-num text-4xl font-black tracking-[0.25em] text-[#ffd900]">
                    {online.roomCode}
                  </div>
                  <button
                    type="button"
                    onClick={onLeaveOnlineRoom}
                    className="px-4 py-1.5 bg-[#dc1e32] text-white text-xs font-black cursor-pointer"
                  >
                    إلغاء الغرفة
                  </button>
                </div>
              ) : (
                <div className="my-auto grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={!online.isOnline}
                    onClick={onCreateOnlineRoom}
                    className="p-4 border-2 border-[#ffd900] bg-[#1532b8]/85 hover:bg-[#1e40db] disabled:opacity-45 text-center cursor-pointer flex flex-col items-center gap-1"
                  >
                    <span className="text-base font-black text-[#ffd900]">إنشاء غرفة خاصة</span>
                    <span className="text-[10px] text-white/80">احصل على كود 4 حروف للعب مع صديق</span>
                  </button>

                  <button
                    type="button"
                    disabled={!online.isOnline}
                    onClick={onQuickOnlineMatch}
                    className="p-4 border-2 border-[#00e5ff] bg-[#0e7490]/85 hover:bg-[#0891b2] disabled:opacity-45 text-center cursor-pointer flex flex-col items-center gap-1"
                  >
                    <span className="text-base font-black text-white">مباراة سريعة (Quick)</span>
                    <span className="text-[10px] text-white/80">اتصال تلقائي بأقرب لاعب متاح</span>
                  </button>
                </div>
              )}

              {online.error && (
                <div className="px-3 py-1.5 bg-[#7f1d1d]/80 border border-[#f87171] text-xs font-bold text-white">
                  {online.error}
                </div>
              )}
            </div>

            <div className="col-span-5 border border-white/20 bg-[#081331]/94 p-4 flex flex-col justify-between gap-3">
              <div>
                <h3 className="text-sm font-black text-[#ffd900] mb-2">الانضمام لغرفة صديق</h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={4}
                    value={joinCodeInput}
                    onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                    placeholder="كود مثل A7K2"
                    className="flex-1 bg-[#060d24] border border-white/30 px-3 py-2 text-center font-mono-num text-sm font-black tracking-widest text-[#ffd900] outline-none focus:border-[#00e5ff]"
                  />
                  <button
                    type="button"
                    disabled={!online.isOnline || joinCodeInput.trim().length < 4}
                    onClick={() => onJoinOnlineRoom(joinCodeInput)}
                    className="px-4 py-2 bg-[#00e5ff] disabled:opacity-45 text-[#060d24] font-black text-xs cursor-pointer"
                  >
                    دخول
                  </button>
                </div>
              </div>

              <div className="p-3 bg-[#060d24] border border-white/15 flex items-center gap-2.5">
                <ClubCrest team={userTeam} size={38} />
                <div className="min-w-0">
                  <div className="text-[10px] text-[#00e5ff] font-bold">فريقك في الأونلاين</div>
                  <div className="text-sm font-black truncate">{userTeam.arabicName}</div>
                  <div className="text-[10px] text-white/65">مزامنة حية عبر WebSocket</div>
                </div>
              </div>

              <p className="text-[10px] text-white/75 leading-relaxed font-semibold">
                {online.isOnline
                  ? 'افتح اللعبة في جهازين أو تبويبين بنفس الرابط، أنشئ غرفة في الأول وأدخل الكود في الثاني لتبدأ المباراة فوراً!'
                  : 'أنت حالياً في وضع الأوفلاين — يمكنك لعب المباريات والبطولات وضربات الجزاء بدون إنترنت.'}
              </p>
            </div>
          </div>
        )}

        {/* STORE, PROMO VIDEO, SCREENSHOTS & OFFLINE PWA INSTALL */}
        {tab === 'store' && <StorePromoPanel />}

        {/* SETTINGS TAB */}
        {tab === 'settings' && (
          <div className="w-full h-full grid grid-cols-2 sm:grid-cols-3 gap-2.5 overflow-y-auto p-1">
            <div className="border border-white/15 bg-[#060d24]/92 p-3 flex flex-col gap-2">
              <div className="text-xs sm:text-sm font-black text-[#ffd900] flex items-center gap-1.5">
                <Clock size={15} /> مدة المباراة
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {DURATION_LABELS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onChangeSettings({ ...settings, duration: d.id })}
                    className={`p-2 border text-center cursor-pointer ${
                      settings.duration === d.id
                        ? 'bg-[#1532b8] border-[#ffd900] text-[#ffd900]'
                        : 'bg-[#0a1538] border-white/15 text-white/80'
                    }`}
                  >
                    <div className="text-sm font-black font-mono-num">{d.label}</div>
                    <div className="text-[10px] opacity-80">{d.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="border border-white/15 bg-[#060d24]/92 p-3 flex flex-col gap-3">
              <div>
                <div className="text-xs font-black text-[#ffd900] mb-1.5">مستوى الصعوبة</div>
                <div className="grid grid-cols-3 gap-1">
                  {DIFF_LABELS.map((df) => (
                    <button
                      key={df.id}
                      type="button"
                      onClick={() => onChangeSettings({ ...settings, difficulty: df.id })}
                      className={`py-2 text-xs font-bold border cursor-pointer ${
                        settings.difficulty === df.id
                          ? 'bg-[#1532b8] border-[#ffd900] text-[#ffd900]'
                          : 'bg-[#0a1538] border-white/15 text-white/80'
                      }`}
                    >
                      {df.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-black text-[#ffd900] mb-1.5">وقت الملعب</div>
                <div className="grid grid-cols-3 gap-1">
                  {TIME_LABELS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        onChangeSettings({ ...settings, timeOfDay: t.id });
                        onPreviewTimeOfDay(t.id);
                      }}
                      className={`py-2 text-xs font-bold border cursor-pointer ${
                        settings.timeOfDay === t.id
                          ? 'bg-[#1532b8] border-[#ffd900] text-[#ffd900]'
                          : 'bg-[#0a1538] border-white/15 text-white/80'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="col-span-2 sm:col-span-1 border border-white/15 bg-[#060d24]/92 p-3 flex flex-col gap-3">
              <div>
                <div className="text-xs font-black text-[#ffd900] mb-1.5">زاوية الكاميرا</div>
                <div className="grid grid-cols-3 gap-1">
                  {CAMERA_LABELS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        onChangeSettings({ ...settings, cameraPreset: c.id });
                        onPreviewCamera(c.id);
                      }}
                      className={`py-1.5 text-[10px] font-bold border cursor-pointer ${
                        settings.cameraPreset === c.id
                          ? 'bg-[#1532b8] border-[#ffd900] text-[#ffd900]'
                          : 'bg-[#0a1538] border-white/15 text-white/80'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-black text-[#ffd900] mb-1.5">جودة الرسوميات</div>
                <div className="grid grid-cols-4 gap-1">
                  {QUALITY_LABELS.map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        onChangeSettings({ ...settings, quality: q.id });
                        onPreviewQuality(q.id);
                      }}
                      className={`py-2 text-[10px] font-bold border cursor-pointer ${
                        settings.quality === q.id
                          ? 'bg-[#ffd900] border-[#ffd900] text-[#060d24]'
                          : 'bg-[#0a1538] border-white/15 text-white/80'
                      }`}
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Persistent Bottom PES Action Footer */}
      <footer className="relative z-10 flex items-center justify-between gap-3 px-3 sm:px-5 h-13 sm:h-15 border-t border-white/15 bg-[#060d24]/95 shrink-0">
        <div className="flex items-center gap-2 text-xs sm:text-sm font-bold min-w-0">
          <ClubCrest team={userTeam} size={26} />
          <span className="truncate">{userTeam.arabicName}</span>
          <span className="text-white/40 font-mono-num">VS</span>
          <span className="truncate text-white/85">{oppTeam.arabicName}</span>
          <ClubCrest team={oppTeam} size={26} />
          <span className="hidden md:inline text-[11px] font-mono-num text-[#ffd900]/90 pr-2 border-r border-white/20">
            {settings.formation} · {durationLabel} · {timeLabel}
          </span>
        </div>

        <button
          type="button"
          onClick={
            tab === 'penalties'
              ? onStartPenalties
              : tab === 'tournaments'
              ? handlePlayTournamentMatch
              : onStartMatch
          }
          className="px-6 sm:px-9 h-9 sm:h-11 bg-[#ffd900] hover:bg-[#ffe338] active:scale-[0.98] text-[#060d24] font-black text-sm sm:text-base flex items-center gap-2 shadow-[0_6px_20px_rgba(255,217,0,0.3)] cursor-pointer shrink-0"
          style={{ transform: 'skewX(-10deg)' }}
        >
          <span className="flex items-center gap-2" style={{ transform: 'skewX(10deg)' }}>
            {tab === 'penalties' ? <Target size={16} /> : <Play size={16} fill="#060d24" />}
            <span>
              {tab === 'penalties'
                ? 'ابدأ ضربات الجزاء'
                : tab === 'tournaments'
                ? 'العب الجولة'
                : 'ابدأ المباراة'}
            </span>
          </span>
        </button>
      </footer>
    </div>
  );
};
