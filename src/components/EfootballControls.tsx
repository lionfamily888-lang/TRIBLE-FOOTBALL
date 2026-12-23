import React, { useRef, useState } from 'react';
import { JoyInput } from '../efootball/types';

interface EfootballControlsProps {
  hasPossession: boolean;
  stamina: number;
  shotCharge: number;
  chasing?: boolean;
  onJoystick: (input: JoyInput) => void;
  onSprintChange: (held: boolean) => void;
  onChaseChange: (held: boolean) => void;
  onPass: () => void;
  onThroughBall: () => void;
  onBlitzShot: () => void;
  onShootStart: () => void;
  onShootEnd: () => void;
  onSteal: () => void;
  onTackle: () => void;
  onSwitch: () => void;
}

export const EfootballControls: React.FC<EfootballControlsProps> = ({
  hasPossession,
  stamina,
  shotCharge,
  chasing,
  onJoystick,
  onSprintChange,
  onChaseChange,
  onPass,
  onThroughBall,
  onBlitzShot,
  onShootStart,
  onShootEnd,
  onSteal,
  onTackle,
  onSwitch,
}) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const maxRadius = 42;

  const updateStick = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnob({ x: dx, y: dy });
    onJoystick({ x: dx / maxRadius, y: dy / maxRadius });
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    onJoystick({ x: 0, y: 0 });
  };

  const chargeDeg = Math.round(Math.max(0, Math.min(1, shotCharge)) * 360);
  const staminaPct = Math.round(Math.max(0, Math.min(1, stamina)) * 100);

  return (
    <div dir="ltr" className="pointer-events-none fixed inset-0 z-20 select-none">
      {/* Left-Thumb Virtual Joystick */}
      <div
        ref={baseRef}
        onPointerDown={(e) => {
          pointerIdRef.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current === e.pointerId) updateStick(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (pointerIdRef.current === e.pointerId) resetStick();
        }}
        onPointerCancel={(e) => {
          if (pointerIdRef.current === e.pointerId) resetStick();
        }}
        className="pointer-events-auto fixed left-4 sm:left-6 bottom-5 sm:bottom-6 w-28 h-28 sm:w-32 sm:h-32 rounded-full border-2 border-white/45 bg-[#060d24]/50 flex items-center justify-center touch-none"
      >
        <div className="w-20 h-20 rounded-full border border-white/20" />
        <div
          className="absolute w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#ffd900]/92 border-2 border-white shadow-[0_4px_14px_rgba(0,0,0,0.45)]"
          style={{
            transform: `translate(${knob.x}px, ${knob.y}px)`,
          }}
        />
      </div>

      {/* Right-Thumb eFootball Action Cluster */}
      <div className="pointer-events-auto fixed right-3 sm:right-6 bottom-4 sm:bottom-6 w-[238px] h-[196px] sm:w-[270px] sm:h-[214px] touch-none">
        {hasPossession ? (
          <>
            {/* Blitz Curler (بلتز) - Top Left Gold/Violet */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onBlitzShot();
              }}
              className="absolute left-0 top-4 w-[62px] h-[62px] sm:w-[68px] sm:h-[68px] rounded-full border-2 border-[#ffd900] bg-[#7c3aed]/92 active:scale-95 text-[#ffd900] font-black text-xs sm:text-sm shadow-[0_0_16px_rgba(255,217,0,0.35)] cursor-pointer"
            >
              بلتز
            </button>

            {/* Through Ball (بينية) - Top Center */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onThroughBall();
              }}
              className="absolute right-[78px] sm:right-[90px] top-0 w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-full border-2 border-[#00e5ff] bg-[#0891b2]/88 active:scale-95 text-white font-black text-xs sm:text-sm shadow-lg cursor-pointer"
            >
              بينية
            </button>

            {/* Shoot (تسديد) with live conic-gradient power charge gauge - Right Center */}
            <div
              className="absolute right-0 top-[48px] sm:top-[52px] w-[76px] h-[76px] sm:w-[86px] sm:h-[86px] rounded-full p-[4px] flex items-center justify-center"
              style={{
                background:
                  shotCharge > 0.01
                    ? `conic-gradient(#ffd900 ${chargeDeg}deg, rgba(255,255,255,0.22) 0deg)`
                    : 'rgba(255,255,255,0.35)',
              }}
            >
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
                className="w-full h-full rounded-full bg-[#dc1e32]/92 active:scale-95 text-white font-black text-sm sm:text-base shadow-lg cursor-pointer"
              >
                تسديد
              </button>
            </div>

            {/* Pass (تمرير) - Bottom Center */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onPass();
              }}
              className="absolute right-[78px] sm:right-[90px] bottom-0 w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-full border-2 border-white/85 bg-[#059669]/90 active:scale-95 text-white font-black text-xs sm:text-sm shadow-lg cursor-pointer"
            >
              تمرير
            </button>

            {/* Sprint (سرعة) with stamina ring - Bottom Left */}
            <div
              className="absolute left-[4px] bottom-[8px] w-14 h-14 sm:w-16 sm:h-16 rounded-full p-[3px] flex items-center justify-center"
              style={{
                background: `conic-gradient(#ffd900 ${staminaPct * 3.6}deg, rgba(255,255,255,0.18) 0deg)`,
              }}
            >
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  onSprintChange(true);
                }}
                onPointerUp={() => onSprintChange(false)}
                onPointerCancel={() => onSprintChange(false)}
                className="w-full h-full rounded-full bg-[#b45309]/90 active:scale-95 text-white font-black text-[11px] sm:text-xs shadow-lg cursor-pointer"
              >
                سرعة
              </button>
            </div>
          </>
        ) : (
          <>
            {/* Chase / Match-Up (مطاردة) - Top Left Hold Button */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                onChaseChange(true);
              }}
              onPointerUp={() => onChaseChange(false)}
              onPointerCancel={() => onChaseChange(false)}
              className={`absolute left-0 top-4 w-[66px] h-[66px] sm:w-[72px] sm:h-[72px] rounded-full border-2 font-black text-[11px] sm:text-xs shadow-lg cursor-pointer active:scale-95 ${
                chasing
                  ? 'border-[#ffd900] bg-[#00e5ff] text-[#060d24] shadow-[0_0_18px_rgba(0,229,255,0.5)]'
                  : 'border-[#00e5ff] bg-[#0e7490]/92 text-white'
              }`}
            >
              مطاردة
            </button>

            {/* Switch (تبديل) - Top Center */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onSwitch();
              }}
              className="absolute right-[78px] sm:right-[90px] top-0 w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-full border-2 border-white/75 bg-[#334155]/88 active:scale-95 text-white font-black text-xs sm:text-sm shadow-lg cursor-pointer"
            >
              تبديل
            </button>

            {/* Press / Steal (ضغط) - Right Center */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onSteal();
              }}
              className="absolute right-0 top-[48px] sm:top-[52px] w-[76px] h-[76px] sm:w-[84px] sm:h-[84px] rounded-full border-2 border-[#00e5ff] bg-[#1532b8]/92 active:scale-95 text-white font-black text-sm sm:text-base shadow-lg cursor-pointer"
            >
              ضغط
            </button>

            {/* Slide Tackle (تدخل) - Bottom Center */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                onTackle();
              }}
              className="absolute right-[78px] sm:right-[90px] bottom-0 w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-full border-2 border-white/80 bg-[#c2410c]/90 active:scale-95 text-white font-black text-xs sm:text-sm shadow-lg cursor-pointer"
            >
              تدخل
            </button>

            {/* Sprint (سرعة) with stamina ring - Bottom Left */}
            <div
              className="absolute left-[4px] bottom-[8px] w-14 h-14 sm:w-16 sm:h-16 rounded-full p-[3px] flex items-center justify-center"
              style={{
                background: `conic-gradient(#ffd900 ${staminaPct * 3.6}deg, rgba(255,255,255,0.18) 0deg)`,
              }}
            >
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  onSprintChange(true);
                }}
                onPointerUp={() => onSprintChange(false)}
                onPointerCancel={() => onSprintChange(false)}
                className="w-full h-full rounded-full bg-[#b45309]/90 active:scale-95 text-white font-black text-[11px] sm:text-xs shadow-lg cursor-pointer"
              >
                سرعة
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
