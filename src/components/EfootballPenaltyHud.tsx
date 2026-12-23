import React from 'react';
import { Home, Mic, MicOff, RotateCcw, Target, Volume2, VolumeX } from 'lucide-react';
import { TEAMS } from '../efootball/teams';
import { HudSnapshot } from '../efootball/types';

interface EfootballPenaltyHudProps {
  hud: HudSnapshot;
  muted: boolean;
  commentatorVoice: boolean;
  onToggleMute: () => void;
  onToggleVoice: () => void;
  onAimChange: (x: number, y?: number) => void;
  onShootStart: () => void;
  onShootEnd: () => void;
  onKeeperDive: (dir: -1 | 0 | 1) => void;
  onRestartShootout: () => void;
  onBackToMenu: () => void;
}

export const EfootballPenaltyHud: React.FC<EfootballPenaltyHudProps> = ({
  hud,
  muted,
  commentatorVoice,
  onToggleMute,
  onToggleVoice,
  onAimChange,
  onShootStart,
  onShootEnd,
  onKeeperDive,
  onRestartShootout,
  onBackToMenu,
}) => {
  const userT = TEAMS[hud.userTeam] || TEAMS['Real Madrid'];
  const oppT = TEAMS[hud.oppTeam] || TEAMS['Barcelona'];
  const pen = hud.penalty;

  const renderDots = (history: ('scored' | 'missed')[], maxRounds = 5) => {
    const total = Math.max(maxRounds, history.length);
    return (
      <div className="flex items-center gap-1">
        {Array.from({ length: total }).map((_, idx) => {
          const r = history[idx];
          if (r === 'scored') {
            return (
              <span
                key={idx}
                className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-[#10b981] border border-white flex items-center justify-center text-[9px] font-black text-white"
              >
                ✓
              </span>
            );
          }
          if (r === 'missed') {
            return (
              <span
                key={idx}
                className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-[#ef4444] border border-white flex items-center justify-center text-[9px] font-black text-white"
              >
                ✕
              </span>
            );
          }
          return (
            <span
              key={idx}
              className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-[#060d24] border border-white/45"
            />
          );
        })}
      </div>
    );
  };

  const pwrPct = Math.round(pen.power * 100);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-4 select-none">
      {/* Top Penalty Shootout Scoreboard & Commentary */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2" dir="ltr">
          <div className="pointer-events-auto flex flex-col bg-[#060d24]/94 border border-white/25 shadow-lg overflow-hidden">
            <div className="flex items-stretch">
              <div className="px-2 py-1 bg-[#1532b8] text-[#ffd900] text-[10px] sm:text-xs font-black flex items-center">
                {pen.isShootout ? `PK R${pen.round}` : 'PENALTY'}
              </div>
              <div className="flex items-center gap-2 px-2.5 py-1">
                <span className="font-mono-num text-xs font-black text-white">{userT.shortName}</span>
                <span className="px-2 py-0.5 bg-[#ffd900] text-[#060d24] font-mono-num text-sm sm:text-base font-black">
                  {pen.userScore} - {pen.oppScore}
                </span>
                <span className="font-mono-num text-xs font-black text-white">{oppT.shortName}</span>
              </div>
            </div>
            {pen.isShootout && (
              <div className="flex items-center justify-between gap-4 px-2.5 py-1.5 border-t border-white/15 bg-[#081331]">
                {renderDots(pen.userHistory)}
                {renderDots(pen.oppHistory)}
              </div>
            )}
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleVoice}
              className={`p-1.5 border cursor-pointer ${
                commentatorVoice
                  ? 'bg-[#1532b8] border-[#00e5ff]/75 text-white'
                  : 'bg-[#060d24]/90 border-white/20 text-white/55'
              }`}
            >
              {commentatorVoice ? <Mic size={15} /> : <MicOff size={15} />}
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="p-1.5 bg-[#060d24]/90 border border-white/20 cursor-pointer"
            >
              {muted ? <VolumeX size={15} className="text-white/55" /> : <Volume2 size={15} className="text-[#ffd900]" />}
            </button>
            <button
              type="button"
              onClick={onBackToMenu}
              className="p-1.5 bg-[#060d24]/90 border border-white/20 hover:border-[#ffd900] cursor-pointer text-white"
              title="القائمة"
            >
              <Home size={15} />
            </button>
          </div>
        </div>

        {hud.commentary && (
          <div className="mx-auto max-w-2xl w-full px-3 py-1 bg-[#060d24]/86 border-x-2 border-[#ffd900] text-center">
            <p className="text-[11px] sm:text-xs font-bold text-[#ffd900] truncate" dir="rtl">
              {hud.commentary}
            </p>
          </div>
        )}
      </div>

      {/* Transient Goal / Save / Post Banner */}
      {hud.bannerTitle && pen.turn !== 'done' && (
        <div dir="rtl" className="my-auto flex justify-center">
          <div
            className="px-8 sm:px-14 py-3 bg-[#060d24]/94 border-y-4 border-[#ffd900] text-center shadow-2xl"
            style={{ transform: 'skewX(-10deg)' }}
          >
            <div style={{ transform: 'skewX(10deg)' }}>
              <div className="text-2xl sm:text-4xl font-black text-[#ffd900] leading-none">
                {hud.bannerTitle}
              </div>
              {hud.bannerSubtitle && (
                <div className="mt-1 text-xs sm:text-base font-extrabold text-white">
                  {hud.bannerSubtitle}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Bottom Interactive Penalty Controls */}
      {pen.turn === 'user_shoot' && (
        <div dir="rtl" className="pointer-events-auto mx-auto w-full max-w-2xl bg-[#060d24]/90 border border-[#ffd900]/65 p-2.5 sm:p-3 flex items-center justify-between gap-3">
          {/* Aim Controls */}
          <div className="flex flex-col gap-1.5 flex-1">
            <div className="flex items-center justify-between text-[11px] font-bold">
              <span className="text-[#00e5ff] flex items-center gap-1">
                <Target size={13} /> دورك للتسديد: {pen.shooterName}
              </span>
              <span className="text-white/65 hidden sm:inline">اختر الزاوية ثم اضغط مطولاً على «سدد»</span>
            </div>
            <div className="grid grid-cols-5 gap-1">
              {[
                { label: 'يسار', x: -0.82 },
                { label: 'وسط يسار', x: -0.42 },
                { label: 'منتصف', x: 0 },
                { label: 'وسط يمين', x: 0.42 },
                { label: 'يمين', x: 0.82 },
              ].map((z) => {
                const active = Math.abs(pen.aimX - z.x) < 0.18;
                return (
                  <button
                    key={z.label}
                    type="button"
                    onClick={() => onAimChange(z.x, pen.aimY)}
                    className={`py-1.5 text-[10px] sm:text-xs font-extrabold border cursor-pointer ${
                      active
                        ? 'bg-[#ffd900] text-[#060d24] border-[#ffd900]'
                        : 'bg-[#0a1538] text-white/80 border-white/20'
                    }`}
                  >
                    {z.label}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => onAimChange(pen.aimX, 0.25)}
                className={`py-1 text-[10px] font-bold border cursor-pointer ${
                  pen.aimY < 0.5 ? 'bg-[#1532b8] border-[#00e5ff] text-white' : 'bg-[#0a1538] border-white/15 text-white/70'
                }`}
              >
                تسديدة أرضية
              </button>
              <button
                type="button"
                onClick={() => onAimChange(pen.aimX, 0.82)}
                className={`py-1 text-[10px] font-bold border cursor-pointer ${
                  pen.aimY >= 0.5 ? 'bg-[#1532b8] border-[#00e5ff] text-white' : 'bg-[#0a1538] border-white/15 text-white/70'
                }`}
              >
                في المقص العلوي
              </button>
            </div>
          </div>

          {/* Charge & Shoot Button */}
          <div className="flex flex-col items-center gap-1 shrink-0 w-24 sm:w-28">
            <div className="w-full h-2 bg-[#0a1538] border border-white/25 overflow-hidden">
              <div
                className="h-full transition-[width] duration-75"
                style={{
                  width: `${pwrPct}%`,
                  background: pwrPct > 88 ? '#ef4444' : 'linear-gradient(90deg, #00e5ff, #ffd900)',
                }}
              />
            </div>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                onShootStart();
              }}
              onPointerUp={(e) => {
                e.preventDefault();
                onShootEnd();
              }}
              onPointerCancel={() => onShootEnd()}
              className="w-full py-3 bg-[#dc1e32] hover:bg-[#ef233c] active:scale-95 text-white font-black text-sm sm:text-base border-2 border-white cursor-pointer"
            >
              سدد!
            </button>
          </div>
        </div>
      )}

      {pen.turn === 'user_save' && (
        <div dir="rtl" className="pointer-events-auto mx-auto w-full max-w-xl bg-[#060d24]/92 border border-[#00e5ff]/75 p-3 flex flex-col gap-2">
          <div className="text-center text-xs sm:text-sm font-black text-[#00e5ff]">
            دورك لحراسة المرمى ({pen.keeperName}) — اختر جهة الارتماء قبل التسديد!
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { dir: -1 as const, label: 'ارتمِ يسار' },
              { dir: 0 as const, label: 'ثبت بالمنتصف' },
              { dir: 1 as const, label: 'ارتمِ يمين' },
            ].map((opt) => (
              <button
                key={opt.dir}
                type="button"
                onClick={() => onKeeperDive(opt.dir)}
                className={`py-2.5 text-xs sm:text-sm font-black border-2 cursor-pointer ${
                  pen.keeperDive === opt.dir
                    ? 'bg-[#00e5ff] text-[#060d24] border-white'
                    : 'bg-[#1532b8] text-white border-white/25'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {pen.turn === 'done' && (
        <div dir="rtl" className="pointer-events-auto mx-auto w-full max-w-md border-2 border-[#ffd900] bg-[#081331] p-4 flex flex-col gap-3 text-center my-auto shadow-2xl">
          <div className="text-2xl font-black text-[#ffd900]">
            {pen.winner === 'user' ? 'انتصار تاريخي بركلات الترجيح!' : 'هارد لك! انتهت ركلات الترجيح'}
          </div>
          <div className="font-mono-num text-3xl font-black text-white">
            {userT.shortName} {pen.userScore} - {pen.oppScore} {oppT.shortName}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onRestartShootout}
              className="py-2.5 bg-[#ffd900] text-[#060d24] font-black text-sm flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw size={16} />
              <span>إعادة الترجيح</span>
            </button>
            <button
              type="button"
              onClick={onBackToMenu}
              className="py-2.5 bg-[#1532b8] text-white font-bold text-sm flex items-center justify-center gap-1.5 border border-white/25 cursor-pointer"
            >
              <Home size={16} />
              <span>القائمة الرئيسية</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
