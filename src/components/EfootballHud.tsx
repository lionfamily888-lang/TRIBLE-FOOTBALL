import React from 'react';
import {
  Camera,
  Home,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { TEAMS } from '../efootball/teams';
import { CameraPreset, HudSnapshot, QualityMode } from '../efootball/types';

interface EfootballHudProps {
  hud: HudSnapshot;
  muted: boolean;
  commentatorVoice: boolean;
  cameraPreset: CameraPreset;
  quality: QualityMode;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onToggleVoice: () => void;
  onCycleCamera: () => void;
  onSetQuality: (q: QualityMode) => void;
  onContinueSecondHalf: () => void;
  onRestart: () => void;
  onBackToMenu: () => void;
  onGkDive?: (dir: -1 | 0 | 1) => void;
}

const CAMERA_LABEL: Record<CameraPreset, string> = {
  broadcast: 'تلفزيون',
  dynamic: 'ديناميك',
  endline: 'خلفية',
  fpv: 'منظور أول',
  gk_fpv: 'حارس أول',
};

const QUALITY_OPTS: { id: QualityMode; label: string }[] = [
  { id: 'auto', label: 'تلقائي' },
  { id: 'high', label: 'عالية' },
  { id: 'medium', label: 'متوسطة' },
  { id: 'lite', label: 'خفيفة' },
];

function formatPesClock(clockSeconds: number, duration: number): string {
  const virtualSeconds = Math.max(0, (clockSeconds / Math.max(1, duration)) * 90 * 60);
  const mins = Math.floor(virtualSeconds / 60);
  const secs = Math.floor(virtualSeconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const EfootballHud: React.FC<EfootballHudProps> = ({
  hud,
  muted,
  commentatorVoice,
  cameraPreset,
  quality,
  onTogglePause,
  onToggleMute,
  onToggleVoice,
  onCycleCamera,
  onSetQuality,
  onContinueSecondHalf,
  onRestart,
  onBackToMenu,
  onGkDive,
}) => {
  const userT = TEAMS[hud.userTeam] || TEAMS['Real Madrid'];
  const oppT = TEAMS[hud.oppTeam] || TEAMS['Barcelona'];

  const pesClock = formatPesClock(hud.clockSeconds, hud.duration);
  const halfBadge = hud.phase === 'halftime' ? 'HT' : hud.phase === 'fulltime' ? 'FT' : hud.half === 1 ? '1H' : '2H';

  const totalPoss = hud.stats.userPossessionTime + hud.stats.oppPossessionTime;
  const userPossPct = totalPoss > 0 ? Math.round((hud.stats.userPossessionTime / totalPoss) * 100) : 50;
  const oppPossPct = 100 - userPossPct;

  const statRows = [
    { label: 'الاستحواذ', u: `${userPossPct}%`, a: `${oppPossPct}%` },
    { label: 'التسديدات', u: hud.stats.userShots, a: hud.stats.oppShots },
    { label: 'على المرمى', u: hud.stats.userShotsOnTarget, a: hud.stats.oppShotsOnTarget },
    { label: 'الركنيات', u: hud.stats.userCorners, a: hud.stats.oppCorners },
    { label: 'التصديات', u: hud.stats.userSaves, a: '-' },
    { label: 'الأخطاء', u: hud.stats.userFouls, a: hud.stats.oppFouls },
    { label: 'إنذارات صفراء', u: hud.stats.userYellows, a: hud.stats.oppYellows },
  ];

  return (
    <>
      {/* Top Broadcast Bar */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-col items-stretch p-2 sm:p-3 gap-1">
        <div className="flex items-start justify-between gap-2" dir="ltr">
          {/* Authentic PES / eFootball Scoreboard with Half + MM:SS + Added Stoppage Time */}
          <div className="pointer-events-auto flex items-stretch shadow-lg border border-white/25 bg-[#060d24]/94 overflow-hidden">
            {/* Half Indicator */}
            <div className="flex items-center justify-center px-1.5 sm:px-2 bg-[#0b1f66] text-[#00e5ff] font-mono-num text-[10px] sm:text-xs font-black border-r border-white/15">
              {halfBadge}
            </div>

            {/* PES MM:SS Match Clock */}
            <div className="flex items-center justify-center px-2 sm:px-2.5 bg-[#1532b8] text-[#ffd900] font-mono-num text-xs sm:text-sm font-black border-r border-white/20 min-w-[54px]">
              {pesClock}
            </div>

            {/* Stoppage Time Badge (+2' / +3') */}
            {hud.inStoppage && (
              <div className="flex items-center justify-center px-1.5 bg-[#dc1e32] text-white font-mono-num text-[11px] font-black border-r border-white/20">
                +{hud.stoppageMinutes}&apos;
              </div>
            )}

            {/* Home Team */}
            <div className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5">
              <span
                className="w-1.5 h-4 sm:h-5 shrink-0 border border-white/40"
                style={{ backgroundColor: userT.accentHex }}
              />
              <span className="font-mono-num text-xs sm:text-sm font-black tracking-wide text-white">
                {userT.shortName}
              </span>
            </div>

            {/* Score */}
            <div className="flex items-center gap-1.5 px-2.5 sm:px-3 bg-[#ffd900] text-[#060d24] font-mono-num text-base sm:text-lg font-black leading-none">
              <span>{hud.scoreU}</span>
              <span className="opacity-60">-</span>
              <span>{hud.scoreA}</span>
            </div>

            {/* Away Team */}
            <div className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5">
              <span className="font-mono-num text-xs sm:text-sm font-black tracking-wide text-white">
                {oppT.shortName}
              </span>
              <span
                className="w-1.5 h-4 sm:h-5 shrink-0 border border-white/40"
                style={{ backgroundColor: oppT.accentHex }}
              />
            </div>
          </div>

          {/* Right Compact Controls */}
          <div className="pointer-events-auto flex items-center gap-1.5">
            <div className="hidden sm:flex items-center px-2 py-1.5 bg-[#060d24]/88 border border-white/15 font-mono-num text-[11px] font-bold text-[#00e5ff]">
              {hud.fps} FPS
            </div>

            <button
              type="button"
              onClick={onCycleCamera}
              className="flex items-center gap-1 px-2 py-1.5 bg-[#060d24]/90 border border-white/20 hover:border-[#ffd900] text-[11px] font-bold text-white cursor-pointer"
              title="تغيير زاوية الكاميرا"
            >
              <Camera size={14} className="text-[#ffd900]" />
              <span className="hidden sm:inline">{CAMERA_LABEL[cameraPreset]}</span>
            </button>

            <button
              type="button"
              onClick={onToggleVoice}
              className={`p-1.5 border cursor-pointer ${
                commentatorVoice
                  ? 'bg-[#1532b8]/95 border-[#00e5ff]/70 text-white'
                  : 'bg-[#060d24]/90 border-white/20 text-white/55'
              }`}
              title="صوت فارس عوض"
            >
              {commentatorVoice ? <Mic size={15} /> : <MicOff size={15} />}
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              className="p-1.5 bg-[#060d24]/90 border border-white/20 hover:border-[#ffd900] cursor-pointer"
              title={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
            >
              {muted ? <VolumeX size={15} className="text-white/55" /> : <Volume2 size={15} className="text-[#ffd900]" />}
            </button>

            <button
              type="button"
              onClick={onTogglePause}
              className="p-1.5 bg-[#060d24]/90 border border-white/20 hover:border-[#ffd900] cursor-pointer"
              title="إيقاف مؤقت"
            >
              <Pause size={15} className="text-white" />
            </button>
          </div>
        </div>

        {/* Live Fares Awad Commentary Ticker */}
        {hud.commentary && (
          <div className="mx-auto max-w-2xl w-full px-3 py-1 bg-[#060d24]/86 border-x-2 border-[#ffd900] text-center">
            <p className="text-[11px] sm:text-xs font-bold text-[#ffd900] truncate" dir="rtl">
              {hud.commentary}
            </p>
          </div>
        )}
      </div>

      {/* Dedicated First-Person Goalkeeper Career Dive Bar */}
      {hud.mode === 'gk_career' && hud.phase === 'playing' && onGkDive && (
        <div
          dir="rtl"
          className="fixed inset-x-0 bottom-5 z-20 flex flex-col items-center gap-2 px-4"
        >
          <div className="px-4 py-1 bg-[#060d24]/92 border border-[#ffd900] text-xs font-black text-[#ffd900]">
            التصديات: {hud.stats.userSaves} · الأهداف المستقبلة: {hud.scoreA}
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onGkDive(-1)}
              className="px-5 sm:px-8 py-3 bg-[#1532b8] hover:bg-[#1e40db] border-2 border-[#00e5ff] text-white font-black text-sm sm:text-base cursor-pointer active:scale-95"
            >
              ارتمِ يسار
            </button>
            <button
              type="button"
              onClick={() => onGkDive(0)}
              className="px-5 sm:px-8 py-3 bg-[#060d24]/92 hover:bg-[#0f1f54] border-2 border-[#ffd900] text-[#ffd900] font-black text-sm sm:text-base cursor-pointer active:scale-95"
            >
              ثبت بالمنتصف
            </button>
            <button
              type="button"
              onClick={() => onGkDive(1)}
              className="px-5 sm:px-8 py-3 bg-[#1532b8] hover:bg-[#1e40db] border-2 border-[#00e5ff] text-white font-black text-sm sm:text-base cursor-pointer active:scale-95"
            >
              ارتمِ يمين
            </button>
          </div>
        </div>
      )}

      {/* Bottom-Center Radar Minimap & Selected Player Plate */}
      {hud.mode !== 'gk_career' && hud.phase !== 'halftime' && hud.phase !== 'fulltime' && hud.phase !== 'paused' && (
        <div className="pointer-events-none fixed bottom-2.5 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1">
          {hud.activePlayerName && (
            <div className="flex items-center gap-1.5 px-2.5 py-0.5 bg-[#060d24]/90 border border-[#00e5ff]/60 text-[11px] font-bold">
              <span className="font-mono-num text-[#ffd900] font-black">
                #{hud.activePlayerNumber}
              </span>
              <span className="text-white max-w-[120px] truncate">{hud.activePlayerName}</span>
            </div>
          )}

          <div className="relative w-[132px] sm:w-[162px] h-[72px] sm:h-[90px] bg-[#0a2f1d]/90 border border-white/40 overflow-hidden shadow-md">
            <div className="absolute inset-y-0 left-1/2 w-px bg-white/35" />
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full border border-white/30" />
            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-3 h-9 border-r border-y border-white/30" />
            <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-9 border-l border-y border-white/30" />

            {hud.radar.map((dot, idx) => {
              const left = `${Math.max(4, Math.min(96, (dot.x + 1) * 50))}%`;
              const top = `${Math.max(6, Math.min(94, (dot.z + 1) * 50))}%`;
              if (dot.team === 'ball') {
                return (
                  <span
                    key={`b-${idx}`}
                    className="absolute w-2 h-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ffd900] border border-[#060d24]"
                    style={{ left, top }}
                  />
                );
              }
              if (dot.team === 'ref') {
                return (
                  <span
                    key={`r-${idx}`}
                    className="absolute w-1.5 h-1.5 -translate-x-1/2 -translate-y-1/2 rounded-sm bg-[#d9f916] border border-black"
                    style={{ left, top }}
                  />
                );
              }
              return (
                <span
                  key={`p-${idx}`}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${
                    dot.selected
                      ? 'w-2.5 h-2.5 bg-[#00e5ff] border border-white'
                      : dot.team === 'user'
                      ? 'w-1.5 h-1.5 bg-white'
                      : 'w-1.5 h-1.5 bg-[#ff4d6d]'
                  }`}
                  style={{ left, top }}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* Transient Event Banner (Kickoff / Goal / Foul / Card / Throw-In / Corner / Goal Kick) */}
      {(hud.phase === 'kickoff' ||
        hud.phase === 'goal' ||
        hud.phase === 'foul' ||
        hud.phase === 'throwin' ||
        hud.phase === 'corner' ||
        hud.phase === 'goalkick') &&
        hud.bannerTitle && (
          <div
            dir="rtl"
            className="pointer-events-none fixed inset-x-0 top-1/2 -translate-y-1/2 z-30 flex justify-center px-4"
          >
            <div
              className={`px-8 sm:px-14 py-3 sm:py-4.5 text-center border-y-4 shadow-2xl flex items-center gap-4 ${
                hud.phase === 'goal'
                  ? 'bg-[#060d24]/95 border-[#ffd900]'
                  : hud.phase === 'foul'
                  ? 'bg-[#3b0a18]/95 border-[#ff4d6d]'
                  : hud.phase === 'corner' || hud.phase === 'throwin'
                  ? 'bg-[#072642]/95 border-[#00e5ff]'
                  : 'bg-[#0b1f66]/95 border-[#00e5ff]'
              }`}
              style={{ transform: 'skewX(-10deg)' }}
            >
              {hud.cardType !== 'none' && (
                <span
                  className={`w-6 h-8 sm:w-8 sm:h-11 border-2 border-white shadow-md shrink-0 ${
                    hud.cardType === 'red' ? 'bg-[#ef4444]' : 'bg-[#ffd900]'
                  }`}
                />
              )}
              <div style={{ transform: 'skewX(10deg)' }}>
                <div className="text-3xl sm:text-5xl font-black text-[#ffd900] leading-none">
                  {hud.bannerTitle}
                </div>
                {hud.bannerSubtitle && (
                  <div className="mt-1.5 text-sm sm:text-lg font-extrabold text-white">
                    {hud.bannerSubtitle}
                  </div>
                )}
                {hud.setPieceUserAction && (
                  <div className="mt-1 text-xs font-black text-[#00e5ff]">
                    اضغط «تمرير» أو «تسديد» للتنفيذ!
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

      {/* PES Horizontal Pause Menu */}
      {hud.phase === 'paused' && (
        <div
          dir="rtl"
          className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 bg-[#040a1d]/84"
        >
          <div className="w-full max-w-2xl border-2 border-[#ffd900]/75 bg-[#081331] grid grid-cols-12 overflow-hidden">
            {/* Left Actions Panel (5 cols) */}
            <div className="col-span-5 p-4 flex flex-col gap-2.5 border-l border-white/15 bg-[#060d24]">
              <div>
                <div className="text-[11px] font-mono-num text-[#00e5ff] font-bold">
                  {hud.half === 1 ? 'الشوط الأول' : 'الشوط الثاني'} · {pesClock}
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-[#ffd900]">إيقاف مؤقت</h2>
              </div>

              <button
                type="button"
                onClick={onTogglePause}
                className="w-full py-2.5 bg-[#ffd900] text-[#060d24] font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play size={16} fill="#060d24" />
                <span>استئناف المباراة</span>
              </button>

              <button
                type="button"
                onClick={onCycleCamera}
                className="w-full py-2 bg-[#0a1538] border border-white/20 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <Camera size={14} className="text-[#ffd900]" />
                <span>الكاميرا: {CAMERA_LABEL[cameraPreset]}</span>
              </button>

              <button
                type="button"
                onClick={onRestart}
                className="w-full py-2 bg-[#1532b8] border border-white/20 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw size={14} />
                <span>إعادة المباراة</span>
              </button>

              <button
                type="button"
                onClick={onBackToMenu}
                className="w-full py-2 bg-[#0a1538] border border-white/20 text-white/85 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer mt-auto"
              >
                <Home size={14} />
                <span>القائمة الرئيسية</span>
              </button>
            </div>

            {/* Right Stats & Graphics Panel (7 cols) */}
            <div className="col-span-7 p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between px-3 py-2 bg-[#060d24] border border-white/15">
                <span className="text-xs font-extrabold truncate">{userT.arabicName}</span>
                <span className="font-mono-num text-xl font-black text-[#ffd900] px-3">
                  {hud.scoreU} - {hud.scoreA}
                </span>
                <span className="text-xs font-extrabold truncate">{oppT.arabicName}</span>
              </div>

              <div className="flex flex-col gap-1 text-[11px]">
                {statRows.slice(0, 4).map((row) => (
                  <div
                    key={row.label}
                    className="grid grid-cols-[1fr_auto_1fr] items-center py-0.5 border-b border-white/10"
                  >
                    <span className="font-mono-num font-bold text-[#00e5ff] text-right">{row.u}</span>
                    <span className="text-white/75 font-bold px-3">{row.label}</span>
                    <span className="font-mono-num font-bold text-white/90 text-left">{row.a}</span>
                  </div>
                ))}
              </div>

              <div className="mt-auto">
                <div className="text-[11px] font-bold text-white/70 mb-1">جودة الجرافيكس</div>
                <div className="grid grid-cols-4 gap-1">
                  {QUALITY_OPTS.map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => onSetQuality(q.id)}
                      className={`py-1.5 text-[11px] font-bold border cursor-pointer ${
                        quality === q.id
                          ? 'bg-[#ffd900] text-[#060d24] border-[#ffd900]'
                          : 'bg-[#060d24] text-white/80 border-white/20'
                      }`}
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PES Horizontal Half-Time Break Overlay */}
      {hud.phase === 'halftime' && (
        <div
          dir="rtl"
          className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 bg-[#040a1d]/86"
        >
          <div className="w-full max-w-2xl border-2 border-[#00e5ff] bg-[#081331] overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2 bg-[#1532b8]">
              <span className="text-xs sm:text-sm font-black text-[#ffd900]">
                استراحة الشوط الأول · HALF TIME
              </span>
              <span className="font-mono-num text-xs font-bold text-white">45:00</span>
            </div>

            <div className="grid grid-cols-12 gap-4 p-4 items-center">
              <div className="col-span-5 flex flex-col items-center gap-3 text-center">
                <div className="w-full py-3 bg-[#060d24] border border-white/15">
                  <div className="text-xs font-bold text-white/70 truncate px-2">
                    {userT.arabicName} × {oppT.arabicName}
                  </div>
                  <div className="font-mono-num text-4xl font-black text-[#ffd900] mt-1">
                    {hud.scoreU} - {hud.scoreA}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onContinueSecondHalf}
                  className="w-full py-3 bg-[#ffd900] hover:bg-[#ffe338] text-[#060d24] font-black text-sm sm:text-base flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play size={18} fill="#060d24" />
                  <span>ابدأ الشوط الثاني</span>
                </button>
              </div>

              <div className="col-span-7 flex flex-col gap-1.5 text-xs">
                {statRows.map((row) => (
                  <div
                    key={row.label}
                    className="grid grid-cols-[1fr_auto_1fr] items-center py-1 border-b border-white/10"
                  >
                    <span className="font-mono-num font-bold text-[#00e5ff] text-right">{row.u}</span>
                    <span className="text-white/75 font-bold px-3">{row.label}</span>
                    <span className="font-mono-num font-bold text-white/90 text-left">{row.a}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full-Time Horizontal Match Summary */}
      {hud.phase === 'fulltime' && (
        <div
          dir="rtl"
          className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 bg-[#040a1d]/88"
        >
          <div className="w-full max-w-2xl border-2 border-[#ffd900] bg-[#081331] overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2 bg-[#1532b8]">
              <span className="text-xs sm:text-sm font-black text-[#ffd900]">
                صافرة النهاية · FULL TIME
              </span>
              <span className="text-xs font-extrabold text-white">
                {hud.scoreU > hud.scoreA
                  ? 'انتصار تاريخي!'
                  : hud.scoreU === hud.scoreA
                  ? 'تعادل مثير!'
                  : 'هارد لك! حاول مجدداً'}
              </span>
            </div>

            <div className="grid grid-cols-12 gap-4 p-4 items-center">
              <div className="col-span-5 flex flex-col gap-2.5 text-center">
                <div className="py-3 px-2 bg-[#060d24] border border-white/15">
                  <div className="text-xs font-bold text-white/80 truncate">
                    {userT.arabicName} × {oppT.arabicName}
                  </div>
                  <div className="font-mono-num text-4xl font-black text-[#ffd900] mt-1">
                    {hud.scoreU} - {hud.scoreA}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onRestart}
                  className="py-2.5 bg-[#ffd900] text-[#060d24] font-black text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw size={16} />
                  <span>العب مجدداً</span>
                </button>
                <button
                  type="button"
                  onClick={onBackToMenu}
                  className="py-2 bg-[#1532b8] text-white font-bold text-xs flex items-center justify-center gap-1.5 border border-white/25 cursor-pointer"
                >
                  <Home size={14} />
                  <span>القائمة الرئيسية</span>
                </button>
              </div>

              <div className="col-span-7 flex flex-col gap-1.5 text-xs">
                {statRows.map((row) => (
                  <div
                    key={row.label}
                    className="grid grid-cols-[1fr_auto_1fr] items-center py-1 border-b border-white/10"
                  >
                    <span className="font-mono-num font-bold text-[#00e5ff] text-right">{row.u}</span>
                    <span className="text-white/75 font-bold px-3">{row.label}</span>
                    <span className="font-mono-num font-bold text-white/90 text-left">{row.a}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
