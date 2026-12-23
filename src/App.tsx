/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCw } from 'lucide-react';
import { EfootballControls } from './components/EfootballControls';
import { EfootballHud } from './components/EfootballHud';
import { EfootballLoading } from './components/EfootballLoading';
import { EfootballMenu } from './components/EfootballMenu';
import { EfootballPenaltyHud } from './components/EfootballPenaltyHud';
import { EfootballEngine } from './efootball/engine';
import { multiplayerClient } from './efootball/multiplayer';
import {
  loadCareer,
  resetCustomSquad,
  saveCustomSquad,
  savePreferences,
} from './efootball/storage';
import { pickRandomOpponent, TEAMS } from './efootball/teams';
import { useOnlineStatus } from './hooks/usePWAInstall';
import {
  CameraPreset,
  CompetitionId,
  HudSnapshot,
  MatchSettings,
  QualityMode,
  SavedCareerData,
  TimeOfDay,
} from './efootball/types';

const CAMERA_ORDER: CameraPreset[] = ['broadcast', 'dynamic', 'endline', 'fpv', 'gk_fpv'];

function createInitialSettings(career: SavedCareerData): MatchSettings {
  const userTeam = TEAMS[career.lastTeam] ? career.lastTeam : 'Real Madrid';
  const oppTeam = userTeam === 'Barcelona' ? 'Real Madrid' : pickRandomOpponent(userTeam);
  return {
    mode: 'match',
    competition: 'friendly',
    userTeam,
    oppTeam: userTeam === 'Real Madrid' ? 'Barcelona' : oppTeam,
    duration: 180,
    timeOfDay: 'night',
    difficulty: 'pro',
    cameraPreset: 'dynamic',
    quality: career.quality || 'auto',
    formation: career.formation || '4-3-3',
    tactic: career.tactic || 'possession',
    lineupOrder: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    customSquad:
      career.customSquads?.[userTeam]?.length === 11
        ? career.customSquads[userTeam]
        : undefined,
    muted: false,
    commentatorVoice: true,
  };
}

function tryLockLandscape() {
  try {
    const docEl = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void>;
    };
    if (!document.fullscreenElement && docEl.requestFullscreen) {
      docEl.requestFullscreen().catch(() => {});
    } else if (!document.fullscreenElement && docEl.webkitRequestFullscreen) {
      docEl.webkitRequestFullscreen().catch(() => {});
    }
    const orient = screen.orientation as ScreenOrientation & {
      lock?: (mode: string) => Promise<void>;
    };
    if (orient?.lock) {
      orient.lock('landscape').catch(() => {});
    }
  } catch {
    // ignore in restricted iframes / desktop browsers
  }
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<EfootballEngine | null>(null);

  const isOnline = useOnlineStatus();
  const [career, setCareer] = useState<SavedCareerData>(() => loadCareer());
  const [settings, setSettings] = useState<MatchSettings>(() => createInitialSettings(loadCareer()));
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [dismissRotate, setDismissRotate] = useState(false);
  const [onlineConnected, setOnlineConnected] = useState(false);
  const [onlineRoomCode, setOnlineRoomCode] = useState('');
  const [onlineWaitingQuick, setOnlineWaitingQuick] = useState(false);
  const [onlinePingMs, setOnlinePingMs] = useState<number | null>(null);
  const [onlineError, setOnlineError] = useState('');
  const [onlineNotice, setOnlineNotice] = useState('');

  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const careerRef = useRef(career);
  careerRef.current = career;
  const guestJoyRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const checkOrientation = () => {
      const portrait = window.innerHeight > window.innerWidth && window.innerWidth < 768;
      setIsPortraitMobile(portrait);
      if (!portrait) setDismissRotate(false);
    };
    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);
    return () => {
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('orientationchange', checkOrientation);
    };
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new EfootballEngine(
      container,
      settingsRef.current,
      (snap) => {
        setHud(snap);
        if (snap.phase === 'fulltime' || snap.phase === 'menu' || snap.penalty.turn === 'done') {
          setCareer(loadCareer());
        }
      },
      () => setContextLost(true)
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Wire WebSocket multiplayer events
  useEffect(() => {
    multiplayerClient.setCallbacks({
      onStatus: (connected) => setOnlineConnected(connected),
      onPing: (ms) => setOnlinePingMs(ms),
      onRoomCreated: (code, waitingQuick) => {
        setOnlineError('');
        setOnlineRoomCode(code);
        setOnlineWaitingQuick(waitingQuick);
      },
      onRoomReady: (payload) => {
        setOnlineError('');
        setOnlineRoomCode(payload.code);
        setOnlineWaitingQuick(false);
        setOnlineNotice('');
        tryLockLandscape();
        const isHost = payload.role === 'host';
        const userTeam = isHost ? payload.hostTeam : payload.guestTeam;
        const oppTeam = isHost ? payload.guestTeam : payload.hostTeam;
        const customSquad =
          careerRef.current.customSquads?.[userTeam]?.length === 11
            ? careerRef.current.customSquads[userTeam]
            : undefined;
        const nextSettings: MatchSettings = {
          ...settingsRef.current,
          mode: 'online',
          competition: 'friendly',
          userTeam: payload.hostTeam,
          oppTeam: payload.guestTeam,
          onlineRoomCode: payload.code,
          onlineRole: payload.role,
          customSquad: isHost ? customSquad : undefined,
        };
        setSettings({ ...nextSettings, userTeam, oppTeam });
        engineRef.current?.beginMatchWithLoading(nextSettings);
      },
      onRemoteInput: (x, y, action) => {
        engineRef.current?.applyRemoteInput(x, y, action);
      },
      onRemoteState: (snap) => {
        engineRef.current?.applyNetworkSnapshot(snap);
      },
      onOpponentLeft: () => {
        setOnlineNotice('غادر المنافس الغرفة.');
        setOnlineRoomCode('');
        setOnlineWaitingQuick(false);
        window.setTimeout(() => setOnlineNotice(''), 3500);
      },
      onError: (msg) => {
        setOnlineError(msg);
      },
    });
  }, []);

  // Host broadcasts authoritative match snapshot at ~15Hz during online matches
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (settingsRef.current.mode !== 'online' || !engineRef.current) return;
      if (settingsRef.current.onlineRole === 'host') {
        multiplayerClient.sendState(engineRef.current.getNetworkSnapshot());
      } else if (settingsRef.current.onlineRole === 'guest') {
        multiplayerClient.sendInput(guestJoyRef.current.x, guestJoyRef.current.y);
      }
    }, 66);
    return () => window.clearInterval(timer);
  }, []);

  const handleChangeSettings = useCallback((next: MatchSettings) => {
    setSettings(next);
    savePreferences(next.userTeam, next.quality, next.formation, next.tactic);
    engineRef.current?.setMuted(next.muted);
    engineRef.current?.setCommentatorVoice(next.commentatorVoice);
  }, []);

  const handleStartMatch = useCallback(() => {
    tryLockLandscape();
    const nextSettings: MatchSettings = { ...settingsRef.current, mode: 'match', competition: 'friendly' };
    setSettings(nextSettings);
    savePreferences(nextSettings.userTeam, nextSettings.quality, nextSettings.formation, nextSettings.tactic);
    engineRef.current?.beginMatchWithLoading(nextSettings);
  }, []);

  const handleStartCompetitionMatch = useCallback((comp: CompetitionId, oppTeam: string) => {
    tryLockLandscape();
    const nextSettings: MatchSettings = {
      ...settingsRef.current,
      mode: 'match',
      competition: comp,
      oppTeam,
    };
    setSettings(nextSettings);
    savePreferences(nextSettings.userTeam, nextSettings.quality, nextSettings.formation, nextSettings.tactic);
    engineRef.current?.beginMatchWithLoading(nextSettings);
  }, []);

  const handleStartPenalties = useCallback(() => {
    tryLockLandscape();
    const nextSettings: MatchSettings = { ...settingsRef.current, mode: 'penalties', competition: 'friendly' };
    setSettings(nextSettings);
    savePreferences(nextSettings.userTeam, nextSettings.quality, nextSettings.formation, nextSettings.tactic);
    engineRef.current?.beginMatchWithLoading(nextSettings);
  }, []);

  const handleStartPlayerCareer = useCallback(() => {
    tryLockLandscape();
    const nextSettings: MatchSettings = {
      ...settingsRef.current,
      mode: 'player_career',
      cameraPreset: 'fpv',
    };
    setSettings(nextSettings);
    savePreferences(nextSettings.userTeam, nextSettings.quality, nextSettings.formation, nextSettings.tactic);
    engineRef.current?.beginMatchWithLoading(nextSettings);
  }, []);

  const handleStartGkCareer = useCallback(() => {
    tryLockLandscape();
    const nextSettings: MatchSettings = {
      ...settingsRef.current,
      mode: 'gk_career',
      cameraPreset: 'gk_fpv',
    };
    setSettings(nextSettings);
    savePreferences(nextSettings.userTeam, nextSettings.quality, nextSettings.formation, nextSettings.tactic);
    engineRef.current?.beginMatchWithLoading(nextSettings);
  }, []);

  const handleCompleteLoading = useCallback(() => {
    engineRef.current?.completeLoading();
  }, []);

  const handleContinueSecondHalf = useCallback(() => {
    engineRef.current?.continueSecondHalf();
  }, []);

  const handleBackToMenu = useCallback(() => {
    if (settingsRef.current.mode === 'online') {
      multiplayerClient.leave();
      setOnlineRoomCode('');
      setOnlineWaitingQuick(false);
    }
    engineRef.current?.returnToMenu();
    setCareer(loadCareer());
  }, []);

  const handleSaveCustomSquad = useCallback((teamName: string, players: string[]) => {
    const updated = saveCustomSquad(teamName, players);
    setCareer(updated);
  }, []);

  const handleResetCustomSquad = useCallback((teamName: string) => {
    const updated = resetCustomSquad(teamName);
    setCareer(updated);
  }, []);

  const handleCreateOnlineRoom = useCallback(() => {
    setOnlineError('');
    void multiplayerClient.createRoom(settingsRef.current.userTeam).catch(() => {});
  }, []);

  const handleJoinOnlineRoom = useCallback((code: string) => {
    setOnlineError('');
    void multiplayerClient.joinRoom(code, settingsRef.current.userTeam).catch(() => {});
  }, []);

  const handleQuickOnlineMatch = useCallback(() => {
    setOnlineError('');
    void multiplayerClient.quickMatch(settingsRef.current.userTeam).catch(() => {});
  }, []);

  const handleLeaveOnlineRoom = useCallback(() => {
    multiplayerClient.leave();
    setOnlineRoomCode('');
    setOnlineWaitingQuick(false);
  }, []);

  const handlePreviewTimeOfDay = useCallback((mode: TimeOfDay) => {
    engineRef.current?.setTimeOfDay(mode);
  }, []);

  const handlePreviewCamera = useCallback((preset: CameraPreset) => {
    engineRef.current?.setCameraPreset(preset);
  }, []);

  const handleQualityChange = useCallback((mode: QualityMode) => {
    setSettings((prev) => {
      const next = { ...prev, quality: mode };
      savePreferences(next.userTeam, mode);
      return next;
    });
    engineRef.current?.setQuality(mode);
  }, []);

  const handleToggleMute = useCallback(() => {
    setSettings((prev) => {
      const next = { ...prev, muted: !prev.muted };
      engineRef.current?.setMuted(next.muted);
      return next;
    });
  }, []);

  const handleToggleVoice = useCallback(() => {
    setSettings((prev) => {
      const next = { ...prev, commentatorVoice: !prev.commentatorVoice };
      engineRef.current?.setCommentatorVoice(next.commentatorVoice);
      return next;
    });
  }, []);

  const handleCycleCamera = useCallback(() => {
    setSettings((prev) => {
      const idx = CAMERA_ORDER.indexOf(prev.cameraPreset);
      const nextCam = CAMERA_ORDER[(idx + 1) % CAMERA_ORDER.length];
      engineRef.current?.setCameraPreset(nextCam);
      return { ...prev, cameraPreset: nextCam };
    });
  }, []);

  const handleTogglePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const phase = hud?.phase ?? 'menu';
  const isPenaltyMode = phase === 'penalty' || phase === 'penalty_shootout';
  const showMatchControls =
    phase === 'playing' ||
    phase === 'kickoff' ||
    phase === 'goal' ||
    phase === 'foul' ||
    phase === 'throwin' ||
    phase === 'corner' ||
    phase === 'goalkick';

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#060d24]">
      {/* Isolated WebGL canvas mount */}
      <div ref={mountRef} className="fixed inset-0 z-0" />

      {contextLost && (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center p-6 text-center bg-[#060d24] text-white gap-4"
        >
          <div className="text-2xl font-black text-[#ffd900]">توقف محرك الرسوميات مؤقتاً</div>
          <p className="text-sm text-white/80 max-w-sm">
            يرجى إعادة تحميل الصفحة للاستمرار في اللعب بجودة عالية.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-6 py-2.5 bg-[#ffd900] text-[#060d24] font-black cursor-pointer"
          >
            إعادة تحميل
          </button>
        </div>
      )}

      {!contextLost && isPortraitMobile && !dismissRotate && (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center p-6 text-center bg-[#060d24]/96 text-white gap-4"
        >
          <RotateCw size={44} className="text-[#ffd900]" />
          <div className="text-xl font-black text-[#ffd900]">لف التليفون بالعرض</div>
          <p className="text-xs text-white/80 max-w-xs leading-relaxed">
            اللعبة مصممة بالعرض بالكامل عشان تعيش تجربة بيس الحقيقية بتحكم مريح وشاشة واسعة.
          </p>
          <button
            type="button"
            onClick={() => {
              tryLockLandscape();
              setDismissRotate(true);
            }}
            className="w-full max-w-xs py-2.5 bg-[#ffd900] text-[#060d24] font-black text-sm cursor-pointer"
          >
            تشغيل بالعرض وملء الشاشة
          </button>
          <button
            type="button"
            onClick={() => setDismissRotate(true)}
            className="text-xs text-white/65 underline cursor-pointer"
          >
            كمّل بدون لف الشاشة
          </button>
        </div>
      )}

      {!contextLost && phase === 'menu' && (
        <EfootballMenu
          settings={settings}
          career={career}
          online={{
            connected: onlineConnected,
            roomCode: onlineRoomCode,
            waitingQuick: onlineWaitingQuick,
            pingMs: onlinePingMs,
            error: onlineError,
            isOnline,
          }}
          onChangeSettings={handleChangeSettings}
          onStartMatch={handleStartMatch}
          onStartCompetitionMatch={handleStartCompetitionMatch}
          onStartPenalties={handleStartPenalties}
          onStartPlayerCareer={handleStartPlayerCareer}
          onStartGkCareer={handleStartGkCareer}
          onPreviewTimeOfDay={handlePreviewTimeOfDay}
          onPreviewQuality={handleQualityChange}
          onPreviewCamera={handlePreviewCamera}
          onSaveCustomSquad={handleSaveCustomSquad}
          onResetCustomSquad={handleResetCustomSquad}
          onCreateOnlineRoom={handleCreateOnlineRoom}
          onJoinOnlineRoom={handleJoinOnlineRoom}
          onQuickOnlineMatch={handleQuickOnlineMatch}
          onLeaveOnlineRoom={handleLeaveOnlineRoom}
        />
      )}

      {!isOnline && (
        <div
          dir="rtl"
          className="pointer-events-none fixed top-2 left-1/2 -translate-x-1/2 z-40 px-3 py-1 bg-[#78350f]/92 border border-[#fcd34d] text-[#fef3c7] text-[10px] font-black"
        >
          وضع الأوفلاين — المباريات والبطولات تعمل بدون إنترنت
        </div>
      )}

      {onlineNotice && (
        <div
          dir="rtl"
          className="pointer-events-none fixed top-12 left-1/2 -translate-x-1/2 z-40 px-4 py-1.5 bg-[#060d24]/95 border border-[#ffd900] text-[#ffd900] text-xs font-black"
        >
          {onlineNotice}
        </div>
      )}

      {!contextLost && phase === 'loading' && (
        <EfootballLoading
          userTeam={settings.userTeam}
          oppTeam={settings.oppTeam}
          competition={settings.competition}
          timeOfDay={settings.timeOfDay}
          quality={settings.quality}
          onComplete={handleCompleteLoading}
        />
      )}

      {!contextLost && hud && isPenaltyMode && (
        <EfootballPenaltyHud
          hud={hud}
          muted={settings.muted}
          commentatorVoice={settings.commentatorVoice}
          onToggleMute={handleToggleMute}
          onToggleVoice={handleToggleVoice}
          onAimChange={(x, y) => engineRef.current?.setPenaltyAim(x, y)}
          onShootStart={() => engineRef.current?.startPenaltyCharge()}
          onShootEnd={() => engineRef.current?.releasePenaltyShot()}
          onKeeperDive={(dir) => engineRef.current?.setPenaltyKeeperDive(dir)}
          onRestartShootout={handleStartPenalties}
          onBackToMenu={handleBackToMenu}
        />
      )}

      {!contextLost && hud && phase !== 'menu' && phase !== 'loading' && !isPenaltyMode && (
        <EfootballHud
          hud={hud}
          muted={settings.muted}
          commentatorVoice={settings.commentatorVoice}
          cameraPreset={settings.cameraPreset}
          quality={settings.quality}
          onTogglePause={handleTogglePause}
          onToggleMute={handleToggleMute}
          onToggleVoice={handleToggleVoice}
          onCycleCamera={handleCycleCamera}
          onSetQuality={handleQualityChange}
          onContinueSecondHalf={handleContinueSecondHalf}
          onRestart={handleStartMatch}
          onBackToMenu={handleBackToMenu}
          onGkDive={(dir) => engineRef.current?.setGkCareerDive(dir)}
        />
      )}

      {!contextLost && hud && showMatchControls && hud.mode !== 'gk_career' && (
        <EfootballControls
          hasPossession={hud.hasPossession || hud.setPieceUserAction || (settings.mode === 'online' && settings.onlineRole === 'guest')}
          stamina={hud.stamina}
          shotCharge={hud.shotCharge}
          chasing={hud.chasing}
          onJoystick={(input) => {
            guestJoyRef.current = input;
            engineRef.current?.setJoystick(input);
          }}
          onSprintChange={(held) => engineRef.current?.setSprintHeld(held)}
          onChaseChange={(held) => engineRef.current?.setChaseHeld(held)}
          onPass={() => {
            if (settings.mode === 'online' && settings.onlineRole === 'guest') {
              multiplayerClient.sendInput(guestJoyRef.current.x, guestJoyRef.current.y, 'pass');
            } else {
              engineRef.current?.triggerPass(false);
            }
          }}
          onThroughBall={() => {
            if (settings.mode === 'online' && settings.onlineRole === 'guest') {
              multiplayerClient.sendInput(guestJoyRef.current.x, guestJoyRef.current.y, 'through');
            } else {
              engineRef.current?.triggerPass(true);
            }
          }}
          onBlitzShot={() => {
            if (settings.mode === 'online' && settings.onlineRole === 'guest') {
              multiplayerClient.sendInput(guestJoyRef.current.x, guestJoyRef.current.y, 'blitz');
            } else {
              engineRef.current?.triggerBlitzShot();
            }
          }}
          onShootStart={() => engineRef.current?.beginShotCharge()}
          onShootEnd={() => {
            if (settings.mode === 'online' && settings.onlineRole === 'guest') {
              multiplayerClient.sendInput(guestJoyRef.current.x, guestJoyRef.current.y, 'shoot');
            } else {
              engineRef.current?.releaseShot();
            }
          }}
          onSteal={() => engineRef.current?.triggerSteal()}
          onTackle={() => engineRef.current?.triggerTackle()}
          onSwitch={() => engineRef.current?.triggerSwitch()}
        />
      )}
    </div>
  );
}
