import React, { useEffect, useRef, useState } from 'react';
import { COMPETITIONS, LEAGUES } from '../efootball/leagues';
import { TEAMS } from '../efootball/teams';
import { CompetitionId, QualityMode, TimeOfDay } from '../efootball/types';
import { ClubCrest, LeagueEmblem } from './ClubCrest';
import { JerseyGlyph } from './JerseyGlyph';

interface EfootballLoadingProps {
  userTeam: string;
  oppTeam: string;
  competition?: CompetitionId;
  timeOfDay: TimeOfDay;
  quality: QualityMode;
  onComplete: () => void;
}

const TIPS = [
  'نصيحة: اضغط زر «بينية» لإرسال كرة قاتلة خلف المدافعين في المساحة!',
  'نصيحة: استمر بالضغط على «تسديد» لشحن قوة الصاروخية قبل الإطلاق.',
  'نصيحة: جرّب مهنة اللاعب ومهنة حارس المرمى بكاميرا المنظور الأول الجديدة!',
  'نصيحة: من تبويب «التشكيلة» تقدر تغير الخطة وتبدّل كروت اللاعبين بحرية.',
];

const TIME_TEXT: Record<TimeOfDay, string> = {
  night: 'ليلة أضواء كاشفة',
  sunset: 'أمسية غروب ذهبية',
  day: 'أجواء نهارية مشمسة',
};

const QUALITY_TEXT: Record<QualityMode, string> = {
  auto: 'جودة تلقائية',
  high: 'جودة عالية',
  medium: 'جودة متوسطة',
  lite: 'جودة خفيفة',
};

export const EfootballLoading: React.FC<EfootballLoadingProps> = ({
  userTeam,
  oppTeam,
  competition = 'friendly',
  timeOfDay,
  quality,
  onComplete,
}) => {
  const [progress, setProgress] = useState(0);
  const [tipIndex] = useState(() => Math.floor(Math.random() * TIPS.length));
  const doneRef = useRef(false);

  const u = TEAMS[userTeam] || TEAMS['Real Madrid'];
  const a = TEAMS[oppTeam] || TEAMS['Barcelona'];
  const compInfo = COMPETITIONS[competition] || COMPETITIONS.friendly;
  const leagueInfo = LEAGUES[u.league];

  useEffect(() => {
    const start = performance.now();
    const durationMs = 2050;
    let raf = 0;

    const step = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 2.2);
      const pct = Math.min(100, Math.round(eased * 100));
      setProgress(pct);
      if (t < 1) {
        raf = requestAnimationFrame(step);
      } else if (!doneRef.current) {
        doneRef.current = true;
        window.setTimeout(() => onComplete(), 140);
      }
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [onComplete]);

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-40 flex flex-col justify-between p-5 sm:p-10 text-white overflow-hidden"
      style={{
        background:
          'linear-gradient(135deg, #040a1d 0%, #0b1c54 48%, #040a1d 100%)',
      }}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'repeating-linear-gradient(-25deg, transparent, transparent 48px, rgba(0,229,255,0.22) 48px, rgba(0,229,255,0.22) 50px)',
        }}
      />

      <div className="relative z-10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className="px-3.5 py-1 bg-[#ffd900] text-[#060d24] font-black text-base sm:text-lg"
            style={{ transform: 'skewX(-12deg)' }}
          >
            <span className="inline-block" style={{ transform: 'skewX(12deg)' }}>
              Trible Football
            </span>
          </div>
          <LeagueEmblem competitionId={competition} size={30} />
        </div>
        <div className="text-left text-xs font-bold text-white/80">
          <div>{TIME_TEXT[timeOfDay]}</div>
          <div className="text-[#00e5ff]">{QUALITY_TEXT[quality]}</div>
        </div>
      </div>

      <div className="relative z-10 flex flex-col items-center justify-center gap-5">
        <div className="text-xs sm:text-sm font-bold tracking-wider text-[#ffd900]">
          {competition === 'friendly' ? leagueInfo.arabicName : compInfo.arabicName} · تعليق فارس عوض
        </div>

        <div className="w-full max-w-3xl grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-6 px-4 py-5 border-y-2 border-[#ffd900]/70 bg-[#060d24]/88">
          <div className="flex flex-col items-center gap-1.5 text-center min-w-0">
            <div className="flex items-center gap-2">
              <ClubCrest team={u} size={46} />
              <JerseyGlyph team={u} size={62} />
            </div>
            <div className="text-lg sm:text-2xl font-black truncate w-full">{u.arabicName}</div>
            <div className="text-[11px] text-white/75 font-bold">المدرب: {u.managerAr}</div>
            <div className="font-mono-num text-xs text-[#ffd900] font-bold">
              {u.shortName} · OVR {u.rating}
            </div>
          </div>

          <div className="flex flex-col items-center gap-2">
            <svg
              width="50"
              height="50"
              viewBox="0 0 64 64"
              className="animate-spin"
              style={{ animationDuration: '3.2s' }}
              aria-hidden="true"
            >
              <circle cx="32" cy="32" r="28" fill="#0d1e52" stroke="#ffd900" strokeWidth="4" />
              <polygon points="32,16 45,25 40,41 24,41 19,25" fill="#ffd900" opacity="0.92" />
              <line x1="32" y1="4" x2="32" y2="16" stroke="#ffffff" strokeWidth="2.5" />
              <line x1="58" y1="24" x2="45" y2="25" stroke="#ffffff" strokeWidth="2.5" />
              <line x1="48" y1="54" x2="40" y2="41" stroke="#ffffff" strokeWidth="2.5" />
              <line x1="16" y1="54" x2="24" y2="41" stroke="#ffffff" strokeWidth="2.5" />
              <line x1="6" y1="24" x2="19" y2="25" stroke="#ffffff" strokeWidth="2.5" />
            </svg>
            <div className="font-mono-num text-xl font-black italic text-white">VS</div>
          </div>

          <div className="flex flex-col items-center gap-1.5 text-center min-w-0">
            <div className="flex items-center gap-2">
              <JerseyGlyph team={a} size={62} />
              <ClubCrest team={a} size={46} />
            </div>
            <div className="text-lg sm:text-2xl font-black truncate w-full">{a.arabicName}</div>
            <div className="text-[11px] text-white/75 font-bold">المدرب: {a.managerAr}</div>
            <div className="font-mono-num text-xs text-white/75 font-bold">
              {a.shortName} · OVR {a.rating}
            </div>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-white/85 font-semibold text-center max-w-lg px-2">
          {TIPS[tipIndex]}
        </p>
      </div>

      <div className="relative z-10 w-full max-w-3xl mx-auto flex flex-col gap-2">
        <div className="flex items-end justify-between text-xs sm:text-sm font-bold">
          <span className="text-white/90">
            {progress < 35
              ? 'جاري تجهيز الملعب العملاق والمدرجات...'
              : progress < 72
              ? 'جاري نزول اللاعبين والشعارات والخطط...'
              : progress < 100
              ? 'المعلق فارس عوض يستعد لبداية القمة...'
              : 'انطلاق صافرة البداية!'}
          </span>
          <span className="font-mono-num text-2xl sm:text-3xl font-black text-[#ffd900] leading-none">
            {progress}%
          </span>
        </div>

        <div
          className="h-4 sm:h-5 w-full bg-[#060d24] border border-white/30 overflow-hidden p-0.5"
          style={{ transform: 'skewX(-18deg)' }}
        >
          <div
            className="h-full transition-[width] duration-75"
            style={{
              width: `${progress}%`,
              background: 'linear-gradient(90deg, #00e5ff 0%, #ffd900 68%, #ffae00 100%)',
              boxShadow: '0 0 18px rgba(255,217,0,0.65)',
            }}
          />
        </div>
      </div>
    </div>
  );
};
