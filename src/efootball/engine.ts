import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { efootballAudio } from './audio';
import {
  animateOfficial,
  animateProPlayer,
  createOfficialRig,
  createProPlayerRig,
  OfficialRig,
  PlayerRig,
} from './playerModel';
import {
  BOX_DEPTH,
  BOX_HALF_W,
  buildProStadium,
  GOAL_DEPTH,
  GOAL_HALF_W,
  GOAL_HEIGHT,
  PENALTY_SPOT_X,
  PITCH_HALF_L,
  PITCH_HALF_W,
  StadiumRig,
} from './stadium';
import { FORMATIONS } from './leagues';
import { recordMatchResult } from './storage';
import { getEffectiveKit, kitsTooSimilar, TEAMS } from './teams';
import { createMatchBallTexture, createSoftShadowTexture } from './textures';
import {
  CameraPreset,
  HudSnapshot,
  JoyInput,
  MatchPhase,
  MatchSettings,
  MatchStats,
  PenaltyState,
  QualityMode,
  RadarDot,
  TimeOfDay,
} from './types';

// Default fallback coordinates (overridden dynamically by FORMATIONS[settings.formation])
const FALLBACK_FORMATION: [number, number][] = FORMATIONS['4-3-3'].positions.map((p) => [
  p.rx * PITCH_HALF_L,
  p.rz * PITCH_HALF_W,
]);

const BALL_RADIUS = 0.32;
const GRAVITY = 23.5;
const CONFETTI_COUNT = 180;

const _camGoal = new THREE.Vector3();
const _camLook = new THREE.Vector3();
const _currLook = new THREE.Vector3();
const _rollAxis = new THREE.Vector3();
const _cfMat = new THREE.Matrix4();
const _cfPos = new THREE.Vector3();
const _cfQuat = new THREE.Quaternion();
const _cfEuler = new THREE.Euler();
const _cfScale = new THREE.Vector3(1, 1, 1);

// Dramatic Fares Awad-style Arabic broadcast commentary
const FARES_AWAD: Record<string, string[]> = {
  kickoff: [
    'فارس عوض: بسم الله الرحمن الرحيم! ليلة كروية استثنائية على ملعب ممتلئ بالجماهير!',
    'فارس عوض: يا سلام على هذا الحضور وهذه الأجواء الأوروبية! صافرة البداية الآن!',
  ],
  goalUser: [
    'فارس عوض: الله الله الله! يا ربااااه! هدف للتاريخ! الكرة تعانق الشباك!',
    'فارس عوض: يا ساتر يا ربااااه! صاروخية لا تُصد ولا تُرد! جنون في المدرجات!',
    'فارس عوض: جوووول! فرحة لا توصف! ما هذا الجمال الكروي!',
  ],
  goalOpp: [
    'فارس عوض: هدف للمنافس! يا إلهي، لكن كرة القدم لم تقل كلمتها الأخيرة بعد!',
    'فارس عوض: جووول للخصم! هدوء وتركيز والرد قريب بإذن الله!',
  ],
  shot: [
    'فارس عوض: يسدد يا ربااااه! قذيفة نحو المرمى!',
    'فارس عوض: محاولة خطيرة! الكرة تبحث عن الشباك!',
  ],
  save: [
    'فارس عوض: يا الله! تألق خرافي من الحارس! عملاق بين الخشبات!',
    'فارس عوض: لا يُصدق! الحارس يطير وينقذ هدفاً محققاً!',
  ],
  post: [
    'فارس عوض: في القائم! يا إلهي يا إلهي! سنتيمترات عن المعجزة!',
    'فارس عوض: العارضة تتعاطف وتمنع هدفاً أسطورياً!',
  ],
  pass: [
    'فارس عوض: تمريرة سحرية! رؤية مذهلة للملعب!',
    'فارس عوض: يا سلام على هذه الكرة! متعة حقيقية!',
  ],
  through: [
    'فارس عوض: بينية قاتلة في المساحة! انفراد خطير!',
  ],
  tackle: [
    'فارس عوض: افتكاك عالمي! توقيت مثالي في التدخل!',
  ],
  steal: [
    'فارس عوض: ضغط عالٍ واستخلاص رائع للكرة!',
  ],
  foul: [
    'فارس عوض: صافرة الحكم! خطأ وركلة حرة مباشرة!',
  ],
  yellow: [
    'فارس عوض: بطاقة صفراء من حكم المباراة! تدخل قوي ويستحق الإنذار!',
  ],
  throwin: [
    'فارس عوض: الكرة تتجاوز خط التماس! رمية تماس الآن!',
  ],
  corner: [
    'فارس عوض: ضربة ركنية! خطورة كبيرة داخل منطقة الجزاء!',
  ],
  goalkick: [
    'فارس عوض: ضربة مرمى! الحارس يبدأ الهجمة من الخلف!',
  ],
  penalty: [
    'فارس عوض: ضربة جزاء! يا الله على لحظة الحسم أمام المرمى!',
  ],
  penaltyIntro: [
    'فارس عوض: ركلات الترجيح! الأعصاب مشدودة والملعب على صفيح ساخن!',
  ],
  penaltySaved: [
    'فارس عوض: يتصدى يا ربااااه! الحارس يكتب التاريخ!',
  ],
  penaltyMiss: [
    'فارس عوض: خارج المرمى! يا لها من حسرة في المدرجات!',
  ],
  halftime: [
    'فارس عوض: صافرة نهاية الشوط الأول! استراحة لالتقاط الأنفاس قبل شوط ثانٍ ناري!',
  ],
  secondHalf: [
    'فارس عوض: ينطلق الشوط الثاني الآن! من سيحسم هذه القمة الكبيرة؟!',
  ],
  fulltime: [
    'فارس عوض: صافرة النهاية! انتهت الحكاية وليلة لن تُنسى في كرة القدم!',
  ],
  blitz: [
    'فارس عوض: بلتز كيرلر خيالي! يا ربااااه على الدوران الساحر نحو الزاوية التسعين!',
    'فارس عوض: يا ساتر يا ربااااه! كيرلر عالمي على طريقة الأساطير!',
  ],
  chase: [
    'فارس عوض: مطاردة شرسة وضغط عالٍ! لا يترك للخصم مساحة للتنفس!',
  ],
};

function pickFares(key: string): string {
  const arr = FARES_AWAD[key] || FARES_AWAD.kickoff;
  return arr[Math.floor(Math.random() * arr.length)];
}

function emptyStats(): MatchStats {
  return {
    userGoals: 0,
    oppGoals: 0,
    userShots: 0,
    oppShots: 0,
    userShotsOnTarget: 0,
    oppShotsOnTarget: 0,
    userPasses: 0,
    oppPasses: 0,
    userTackles: 0,
    oppTackles: 0,
    userFouls: 0,
    oppFouls: 0,
    userYellows: 0,
    oppYellows: 0,
    userCorners: 0,
    oppCorners: 0,
    userSaves: 0,
    userPossessionTime: 0,
    oppPossessionTime: 0,
  };
}

function emptyPenaltyState(): PenaltyState {
  return {
    active: false,
    isShootout: false,
    round: 1,
    turn: 'user_shoot',
    userHistory: [],
    oppHistory: [],
    userScore: 0,
    oppScore: 0,
    aimX: 0,
    aimY: 0.45,
    keeperDive: 0,
    power: 0,
    charging: false,
    lastOutcome: '',
    shooterName: '',
    keeperName: '',
    winner: null,
  };
}

export class EfootballEngine {
  private container: HTMLElement;
  private onHudUpdate: (snap: HudSnapshot) => void;
  private onContextLost: () => void;

  private isSoftwareGl: boolean;
  private isTouchMobile: boolean;
  private activeQuality: 'high' | 'medium' | 'lite';

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private anisotropy: number;

  private stadium: StadiumRig | null = null;
  private shadowTex: THREE.CanvasTexture;
  private ballTex: THREE.CanvasTexture;
  private ball: THREE.Mesh;
  private ballShadow: THREE.Mesh;
  private blitzHalo: THREE.Mesh;
  private blitzTrail: THREE.Line;
  private blitzTrailPts: THREE.Vector3[] = [];
  private confettiMesh: THREE.InstancedMesh;
  private confettiVel: Float32Array;
  private confettiActive = 0;

  private playersU: PlayerRig[] = [];
  private playersA: PlayerRig[] = [];
  private referee: OfficialRig;
  private linesmanTop: OfficialRig;
  private linesmanBot: OfficialRig;
  private penTargetRing: THREE.Mesh;

  private ballPos = new THREE.Vector3(0, BALL_RADIUS, 0);
  private ballVel = new THREE.Vector3();
  private ballSpinY = 0;
  private blitzActive = false;
  private ballOwner: PlayerRig | null = null;
  private lastTouchedTeam: 'user' | 'opp' = 'user';
  private lastTouchedPlayer: PlayerRig | null = null;
  private pickupCooldown = 0;
  private selIndex = 9;
  private passTargetIdx = -1;
  private passTargetTimer = 0;
  private chaseHeld = false;

  // Online multiplayer relay state
  private isOnlineGuest = false;
  private remoteGuestInput: JoyInput = { x: 0, y: 0 };
  private guestNetSnap: {
    bx: number; by: number; bz: number;
    scoreU: number; scoreA: number; clockSeconds: number; half: 1 | 2;
    phase: MatchPhase; bannerTitle: string; bannerSubtitle: string;
    pU: number[]; pA: number[];
  } | null = null;

  private settings: MatchSettings;
  private phase: MatchPhase = 'menu';
  private scoreU = 0;
  private scoreA = 0;
  private clockSeconds = 0;
  private half: 1 | 2 = 1;
  private stoppageMinutes = 2;
  private phaseTimer = 0;
  private cheerAmount = 0;
  private commentary = 'فارس عوض: أهلاً بكم في عالم Trible Football 3D! ملعب عملاق وأصوات حقيقية!';
  private bannerTitle = '';
  private bannerSubtitle = '';
  private cardType: 'none' | 'yellow' | 'red' = 'none';
  private setPieceUserAction = false;
  private setPieceTeam: 'user' | 'opp' = 'user';
  private lastScorer = '';
  private lastScorerTeam: 'user' | 'opp' | null = null;
  private stats: MatchStats = emptyStats();
  private pendingSetPiecePos = new THREE.Vector3();
  private stamina = 1;
  private shotCharging = false;
  private shotCharge = 0;
  private camShake = 0;
  private oppPassCooldown = 0;
  private gkCareerDive: -1 | 0 | 1 = 0;
  private gkCareerShotTimer = 2.6;
  private gkCareerFlightActive = false;

  // Penalty state (handles both in-match penalties & dedicated shootout mode)
  private penalty: PenaltyState = emptyPenaltyState();
  private penShotPending = false;
  private penTargetZ = 0;
  private penTargetY = 1.2;
  private penAiShootTimer = 0;
  private penNextTurnTimer = 0;

  private joyInput: JoyInput = { x: 0, y: 0 };
  private keys = new Set<string>();
  private sprintHeld = false;

  private frameId = 0;
  private lastFrameTime = 0;
  private elapsed = 0;
  private lastHudPush = 0;
  private fpsAccum = 0;
  private fpsSamples = 0;
  private currentFps = 60;
  private disposed = false;

  private onResizeBound: () => void;
  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;
  private onContextLostBound: (e: Event) => void;

  constructor(
    container: HTMLElement,
    initialSettings: MatchSettings,
    onHudUpdate: (snap: HudSnapshot) => void,
    onContextLost: () => void
  ) {
    this.container = container;
    this.settings = { ...initialSettings };
    this.onHudUpdate = onHudUpdate;
    this.onContextLost = onContextLost;

    this.isTouchMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2') || probe.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.activeQuality = this.resolveQuality(initialSettings.quality);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && this.activeQuality !== 'lite',
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.applyQualityToRenderer();

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    this.anisotropy = this.activeQuality === 'lite' ? 1 : Math.min(this.renderer.capabilities.getMaxAnisotropy(), 8);

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(46, w / h, 0.5, 420);
    this.camera.position.set(0, 30, 52);
    _currLook.set(0, 1.0, 0);
    this.camera.lookAt(_currLook);

    this.shadowTex = createSoftShadowTexture();
    this.ballTex = createMatchBallTexture(this.anisotropy);

    const ballGeo = new THREE.SphereGeometry(BALL_RADIUS, 24, 18);
    const ballMat = new THREE.MeshStandardMaterial({
      map: this.ballTex,
      roughness: 0.24,
      metalness: 0.08,
    });
    this.ball = new THREE.Mesh(ballGeo, ballMat);
    this.ball.position.copy(this.ballPos);
    this.ball.castShadow = !this.isSoftwareGl && this.activeQuality === 'high';
    this.scene.add(this.ball);

    const bsGeo = new THREE.PlaneGeometry(1.05, 1.05);
    const bsMat = new THREE.MeshBasicMaterial({
      map: this.shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.84,
    });
    this.ballShadow = new THREE.Mesh(bsGeo, bsMat);
    this.ballShadow.rotation.x = -Math.PI / 2;
    this.ballShadow.position.y = 0.04;
    this.scene.add(this.ballShadow);

    // Blitz Curler golden-cyan aura & curving trail
    const haloGeo = new THREE.SphereGeometry(BALL_RADIUS * 1.65, 16, 12);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xffd900,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.blitzHalo = new THREE.Mesh(haloGeo, haloMat);
    this.blitzHalo.visible = false;
    this.scene.add(this.blitzHalo);

    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(20 * 3), 3));
    const trailMat = new THREE.LineBasicMaterial({
      color: 0x00e5ff,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.blitzTrail = new THREE.Line(trailGeo, trailMat);
    this.blitzTrail.frustumCulled = false;
    this.blitzTrail.visible = false;
    this.scene.add(this.blitzTrail);

    // On-pitch Referee & 2 Checkered-Flag Linesmen
    const allowShadows = !this.isSoftwareGl && this.activeQuality === 'high';
    this.referee = createOfficialRig('referee', this.shadowTex, allowShadows);
    this.referee.root.position.set(-4, 0, -9);
    this.linesmanTop = createOfficialRig('linesman', this.shadowTex, allowShadows);
    this.linesmanTop.root.position.set(0, 0, -PITCH_HALF_W - 1.2);
    this.linesmanBot = createOfficialRig('linesman', this.shadowTex, allowShadows);
    this.linesmanBot.root.position.set(0, 0, PITCH_HALF_W + 1.2);
    this.scene.add(this.referee.root, this.linesmanTop.root, this.linesmanBot.root);

    // Subtle 3D aim reticle on the goal mouth during Penalty Kicks
    const trGeo = new THREE.RingGeometry(0.42, 0.56, 28);
    const trMat = new THREE.MeshBasicMaterial({
      color: 0xffd900,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    this.penTargetRing = new THREE.Mesh(trGeo, trMat);
    this.penTargetRing.rotation.y = Math.PI / 2;
    this.penTargetRing.visible = false;
    this.scene.add(this.penTargetRing);

    const cfGeo = new THREE.PlaneGeometry(0.36, 0.18);
    const cfMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    this.confettiMesh = new THREE.InstancedMesh(cfGeo, cfMat, CONFETTI_COUNT);
    this.confettiMesh.visible = false;
    this.confettiMesh.frustumCulled = false;
    this.confettiVel = new Float32Array(CONFETTI_COUNT * 3);
    this.scene.add(this.confettiMesh);

    this.rebuildMatchScene(this.settings.userTeam, this.settings.oppTeam, this.settings.timeOfDay);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.onResizeBound = this.handleResize.bind(this);
    this.onKeyDownBound = this.handleKeyDown.bind(this);
    this.onKeyUpBound = this.handleKeyUp.bind(this);
    this.onContextLostBound = (e: Event) => {
      e.preventDefault();
      this.onContextLost();
    };

    window.addEventListener('resize', this.onResizeBound);
    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLostBound);

    this.lastFrameTime = performance.now();
    this.pushHud(true);
    this.tick();
  }

  private resolveQuality(mode: QualityMode): 'high' | 'medium' | 'lite' {
    if (mode !== 'auto') return mode;
    if (this.isSoftwareGl || this.isTouchMobile) return 'medium';
    return 'high';
  }

  private applyQualityToRenderer() {
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      return;
    }
    if (this.activeQuality === 'high') {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    } else if (this.activeQuality === 'medium') {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
      this.renderer.shadowMap.enabled = false;
    } else {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
    }
  }

  public setQuality(mode: QualityMode) {
    this.settings.quality = mode;
    this.activeQuality = this.resolveQuality(mode);
    this.applyQualityToRenderer();
    if (this.stadium) {
      this.stadium.sunLight.castShadow = !this.isSoftwareGl && this.activeQuality === 'high';
    }
    this.pushHud(true);
  }

  private getFormationCoords(): [number, number][] {
    const form = FORMATIONS[this.settings.formation] || FORMATIONS['4-3-3'];
    return form.positions.map((pos) => [
      pos.rx * PITCH_HALF_L,
      pos.rz * PITCH_HALF_W,
    ]);
  }

  private rebuildMatchScene(userTeamName: string, oppTeamName: string, timeOfDay: TimeOfDay) {
    if (this.stadium) {
      this.scene.remove(this.stadium.group);
      this.stadium.dispose();
      this.stadium = null;
    }
    this.playersU.forEach((p) => { this.scene.remove(p.root); p.dispose(); });
    this.playersA.forEach((p) => { this.scene.remove(p.root); p.dispose(); });
    this.playersU = [];
    this.playersA = [];

    const userT = TEAMS[userTeamName] || TEAMS['Real Madrid'];
    const oppT = TEAMS[oppTeamName] || TEAMS['Barcelona'];
    const isClash = kitsTooSimilar(userT, oppT);
    const homeKit = getEffectiveKit(userT, false);
    const awayKit = getEffectiveKit(oppT, isClash);
    const allowShadows = !this.isSoftwareGl && this.activeQuality === 'high';

    this.stadium = buildProStadium(
      this.anisotropy,
      userT.shortName,
      oppT.shortName,
      homeKit.primaryColor,
      awayKit.primaryColor,
      allowShadows
    );
    this.stadium.applyTimeOfDay(timeOfDay, this.scene);
    this.scene.add(this.stadium.group);

    const coords = this.getFormationCoords();
    const order =
      this.settings.lineupOrder && this.settings.lineupOrder.length === 11
        ? this.settings.lineupOrder
        : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

    const customNames =
      this.settings.customSquad && this.settings.customSquad.length === 11
        ? this.settings.customSquad
        : userT.players;

    coords.forEach(([fx, fz], i) => {
      const isGk = i === 0;
      const srcIdx = order[i] ?? i;
      const gkKit = { primaryColor: 0x10b981, secondaryColor: 0x064e3b, shortsColor: 0x064e3b, socksColor: 0x10b981, pattern: 'solid' as const };
      const p = createProPlayerRig({
        name: customNames[srcIdx] || userT.players[srcIdx] || `P${srcIdx + 1}`,
        number: srcIdx + 1,
        team: 'user',
        isKeeper: isGk,
        kit: isGk ? gkKit : homeKit,
        homeX: fx,
        homeZ: fz,
        shadowTex: this.shadowTex,
        anisotropy: this.anisotropy,
        castShadow: allowShadows,
      });
      this.scene.add(p.root);
      this.playersU.push(p);
    });

    FALLBACK_FORMATION.forEach(([fx, fz], i) => {
      const isGk = i === 0;
      const gkKit = { primaryColor: 0xf97316, secondaryColor: 0x7c2d12, shortsColor: 0x18181b, socksColor: 0xf97316, pattern: 'solid' as const };
      const p = createProPlayerRig({
        name: oppT.players[i] || `P${i + 1}`,
        number: i + 1,
        team: 'opp',
        isKeeper: isGk,
        kit: isGk ? gkKit : awayKit,
        homeX: -fx,
        homeZ: -fz,
        shadowTex: this.shadowTex,
        anisotropy: this.anisotropy,
        castShadow: allowShadows,
      });
      this.scene.add(p.root);
      this.playersA.push(p);
    });

    this.resetKickoffPositions('user');
  }

  private resetKickoffPositions(team: 'user' | 'opp') {
    const coords = this.getFormationCoords();
    this.playersU.forEach((p, i) => {
      p.root.position.set(coords[i][0], 0, coords[i][1]);
      p.vx = 0; p.vz = 0; p.facing = 0;
      p.kickTimer = 0; p.tackleTimer = 0; p.diveTimer = 0; p.throwTimer = 0;
    });
    this.playersA.forEach((p, i) => {
      p.root.position.set(-FALLBACK_FORMATION[i][0], 0, -FALLBACK_FORMATION[i][1]);
      p.vx = 0; p.vz = 0; p.facing = Math.PI;
      p.kickTimer = 0; p.tackleTimer = 0; p.diveTimer = 0; p.throwTimer = 0;
    });
    this.referee.root.position.set(-5, 0, -10);
    this.linesmanTop.root.position.set(0, 0, -PITCH_HALF_W - 1.4);
    this.linesmanBot.root.position.set(0, 0, PITCH_HALF_W + 1.4);
    this.ballPos.set(0, BALL_RADIUS, 0);
    this.ballVel.set(0, 0, 0);
    this.ball.position.copy(this.ballPos);
    this.pickupCooldown = 0;
    this.shotCharging = false;
    this.shotCharge = 0;
    this.penTargetRing.visible = false;

    if (this.settings.mode === 'gk_career') {
      this.setupGkCareerRound();
      return;
    }

    if (team === 'user') {
      const st = this.playersU[9];
      st.root.position.set(-1.1, 0, 0);
      this.ballOwner = st;
      this.selIndex = 9;
      this.lastTouchedTeam = 'user';
      this.lastTouchedPlayer = st;
    } else {
      const st = this.playersA[9];
      st.root.position.set(1.1, 0, 0);
      this.ballOwner = st;
      this.selIndex = 9;
      this.lastTouchedTeam = 'opp';
      this.lastTouchedPlayer = st;
      this.oppPassCooldown = 0.7;
    }
  }

  private setupGkCareerRound() {
    this.gkCareerDive = 0;
    this.gkCareerFlightActive = false;
    this.gkCareerShotTimer = 2.4;
    const gk = this.playersU[0];
    gk.root.position.set(-PITCH_HALF_L + 1.6, 0, 0);
    gk.facing = 0;
    gk.vx = 0;
    gk.vz = 0;
    gk.diveTimer = 0;
    this.selIndex = 0;

    const zStart = (Math.random() - 0.5) * 14;
    const shooter = this.playersA[9];
    shooter.root.position.set(-PITCH_HALF_L + 18.5, 0, zStart);
    shooter.facing = Math.PI;
    this.ballOwner = shooter;
    this.ballPos.set(shooter.root.position.x - 1.0, BALL_RADIUS, zStart);
    this.ballVel.set(0, 0, 0);
    this.lastTouchedTeam = 'opp';
    this.lastTouchedPlayer = shooter;
  }

  public setGkCareerDive(dir: -1 | 0 | 1) {
    this.gkCareerDive = dir;
    const gk = this.playersU[0];
    if (!gk) return;
    // Mirror visually from GK perspective facing +X (left = -Z, right = +Z)
    gk.root.position.z = THREE.MathUtils.clamp(dir * 2.2, -GOAL_HALF_W + 1.1, GOAL_HALF_W - 1.1);
    if (this.gkCareerFlightActive && gk.diveTimer <= 0 && dir !== 0) {
      gk.diveDir = dir;
      gk.diveTimer = 0.56;
    }
  }

  public beginMatchWithLoading(newSettings: MatchSettings) {
    efootballAudio.unlock();
    efootballAudio.setMuted(newSettings.muted);
    efootballAudio.setVoiceEnabled(newSettings.commentatorVoice);
    this.settings = { ...newSettings };
    this.activeQuality = this.resolveQuality(newSettings.quality);
    this.applyQualityToRenderer();

    this.scoreU = 0;
    this.scoreA = 0;
    this.clockSeconds = 0;
    this.half = 1;
    this.stoppageMinutes = 2;
    this.cardType = 'none';
    this.setPieceUserAction = false;
    this.stats = emptyStats();
    this.stamina = 1;
    this.ballSpinY = 0;
    this.blitzActive = false;
    this.blitzTrailPts = [];
    this.blitzHalo.visible = false;
    this.blitzTrail.visible = false;
    this.passTargetIdx = -1;
    this.passTargetTimer = 0;
    this.chaseHeld = false;
    this.isOnlineGuest = newSettings.mode === 'online' && newSettings.onlineRole === 'guest';
    this.guestNetSnap = null;
    this.remoteGuestInput = { x: 0, y: 0 };
    this.confettiMesh.visible = false;
    this.confettiActive = 0;
    this.penalty = emptyPenaltyState();
    this.phase = 'loading';
    this.pushHud(true);

    this.rebuildMatchScene(newSettings.userTeam, newSettings.oppTeam, newSettings.timeOfDay);
  }

  public completeLoading() {
    const uAr = TEAMS[this.settings.userTeam]?.arabicName || this.settings.userTeam;
    const aAr = TEAMS[this.settings.oppTeam]?.arabicName || this.settings.oppTeam;

    if (this.settings.mode === 'penalties') {
      this.startPenaltyShootout();
      return;
    }

    this.phase = 'kickoff';
    this.phaseTimer = 1.65;
    this.bannerTitle =
      this.settings.mode === 'gk_career'
        ? 'مهنة حارس المرمى'
        : this.settings.mode === 'player_career'
        ? 'مهنة لاعب - منظور أول'
        : 'بداية المباراة';
    this.bannerSubtitle = `${uAr} × ${aAr}`;
    this.commentary = pickFares('kickoff');
    efootballAudio.playWhistle('double');
    efootballAudio.setCrowdExcitement(0.35);
    efootballAudio.speakFaresAwad(
      this.settings.mode === 'gk_career'
        ? `أهلاً بكم في ترايبل فوتبول! تحدي حراسة المرمى الآن!`
        : `بسم الله الرحمن الرحيم! أهلاً بكم في ترايبل فوتبول! قمة ${uAr} و${aAr}!`,
      'high'
    );
    this.pushHud(true);
  }

  // Dedicated PES Penalty Shootout Mode (5 rounds + sudden death!)
  public startPenaltyShootout() {
    this.penalty = emptyPenaltyState();
    this.penalty.active = true;
    this.penalty.isShootout = true;
    this.penalty.round = 1;
    this.penalty.turn = 'user_shoot';
    this.phase = 'penalty_shootout';
    this.bannerTitle = 'ضربات الجزاء';
    this.bannerSubtitle = `${TEAMS[this.settings.userTeam]?.arabicName} × ${TEAMS[this.settings.oppTeam]?.arabicName}`;
    this.commentary = pickFares('penaltyIntro');
    this.setupPenaltyKick('user_shoot');
    efootballAudio.playWhistle('short');
    efootballAudio.setCrowdExcitement(0.68);
    efootballAudio.speakFaresAwad('ركلات الترجيح! الأعصاب مشدودة والملعب على صفيح ساخن!', 'high');
    this.pushHud(true);
  }

  private setupPenaltyKick(turn: 'user_shoot' | 'user_save') {
    this.penShotPending = false;
    this.penalty.turn = turn;
    this.penalty.charging = false;
    this.penalty.power = 0;
    this.penalty.lastOutcome = '';
    this.penalty.aimX = 0;
    this.penalty.aimY = 0.45;
    this.penalty.keeperDive = 0;
    this.ballOwner = null;
    this.ballVel.set(0, 0, 0);

    // Move everyone else outside the box respectfully behind the penalty arc
    this.playersU.forEach((p, i) => {
      p.kickTimer = 0; p.diveTimer = 0; p.tackleTimer = 0;
      p.root.position.set(PENALTY_SPOT_X - 18 - (i % 4) * 2.2, 0, -14 + i * 2.6);
      p.facing = 0;
      p.vx = 0; p.vz = 0;
    });
    this.playersA.forEach((p, i) => {
      p.kickTimer = 0; p.diveTimer = 0; p.tackleTimer = 0;
      p.root.position.set(PENALTY_SPOT_X - 18 - (i % 4) * 2.2, 0, -12 + i * 2.6);
      p.facing = 0;
      p.vx = 0; p.vz = 0;
    });

    const userT = TEAMS[this.settings.userTeam] || TEAMS['Real Madrid'];
    const oppT = TEAMS[this.settings.oppTeam] || TEAMS['Barcelona'];

    if (turn === 'user_shoot') {
      const shooterIdx = 6 + ((this.penalty.round - 1) % 5);
      const shooter = this.playersU[shooterIdx];
      const keeper = this.playersA[0];
      shooter.root.position.set(PENALTY_SPOT_X - 2.6, 0, 0);
      shooter.facing = 0;
      keeper.root.position.set(PITCH_HALF_L - 0.55, 0, 0);
      keeper.facing = Math.PI;
      this.ballPos.set(PENALTY_SPOT_X, BALL_RADIUS, 0);
      this.penalty.shooterName = userT.players[shooterIdx] || shooter.name;
      this.penalty.keeperName = oppT.players[0] || keeper.name;
      this.selIndex = shooterIdx;
      this.penTargetRing.visible = true;
      this.penTargetRing.position.set(PITCH_HALF_L - 0.25, 1.35, 0);
    } else {
      const shooterIdx = 6 + ((this.penalty.round - 1) % 5);
      const shooter = this.playersA[shooterIdx];
      const keeper = this.playersU[0];
      shooter.root.position.set(PENALTY_SPOT_X - 2.6, 0, 0);
      shooter.facing = 0;
      keeper.root.position.set(PITCH_HALF_L - 0.55, 0, 0);
      keeper.facing = Math.PI;
      this.ballPos.set(PENALTY_SPOT_X, BALL_RADIUS, 0);
      this.penalty.shooterName = oppT.players[shooterIdx] || shooter.name;
      this.penalty.keeperName = userT.players[0] || keeper.name;
      this.selIndex = 0;
      this.penTargetRing.visible = false;
      this.penAiShootTimer = 2.0; // Gives user time to pick dive direction
    }

    this.referee.root.position.set(PENALTY_SPOT_X - 4.2, 0, -BOX_HALF_W + 6.5);
    this.referee.facing = Math.atan2(0 - this.referee.root.position.z, PITCH_HALF_L - this.referee.root.position.x);
    this.ball.position.copy(this.ballPos);
    this.ballShadow.position.set(this.ballPos.x, 0.04, this.ballPos.z);
  }

  public setPenaltyAim(aimX: number, aimY?: number) {
    if (!this.penalty.active || this.penalty.turn !== 'user_shoot') return;
    this.penalty.aimX = THREE.MathUtils.clamp(aimX, -1, 1);
    if (typeof aimY === 'number') this.penalty.aimY = THREE.MathUtils.clamp(aimY, 0.1, 0.98);
    this.penTargetRing.position.set(
      PITCH_HALF_L - 0.25,
      0.45 + this.penalty.aimY * (GOAL_HEIGHT - 0.55),
      this.penalty.aimX * (GOAL_HALF_W - 0.45)
    );
  }

  public setPenaltyKeeperDive(dir: -1 | 0 | 1) {
    if (!this.penalty.active || this.penalty.turn !== 'user_save') return;
    this.penalty.keeperDive = dir;
    const gk = this.playersU[0];
    gk.root.position.z = THREE.MathUtils.clamp(dir * 1.4, -2.5, 2.5);
  }

  public startPenaltyCharge() {
    if (!this.penalty.active || this.penalty.turn !== 'user_shoot') return;
    efootballAudio.unlock();
    this.penalty.charging = true;
    this.penalty.power = 0.18;
  }

  public releasePenaltyShot() {
    if (!this.penalty.active || this.penalty.turn !== 'user_shoot' || !this.penalty.charging) return;
    const pwr = this.penalty.power;
    this.penalty.charging = false;
    this.penalty.turn = 'resolving';
    this.penTargetRing.visible = false;

    const shooter = this.playersU[this.selIndex];
    const keeper = this.playersA[0];
    shooter.root.position.x = PENALTY_SPOT_X - 0.85;
    shooter.kickTimer = 0.26;

    // Slight risk if over-charged above 0.92
    const skyOffset = pwr > 0.92 ? (pwr - 0.88) * 7.5 : 0;
    const targetZ = this.penalty.aimX * (GOAL_HALF_W - 0.42);
    const targetY = 0.35 + this.penalty.aimY * (GOAL_HEIGHT - 0.45) + skyOffset;
    this.executePenaltyStrike(shooter, keeper, targetZ, targetY, pwr, 'user');
  }

  private executePenaltyStrike(
    shooter: PlayerRig,
    keeper: PlayerRig,
    targetZ: number,
    targetY: number,
    pwr: number,
    shooterTeam: 'user' | 'opp'
  ) {
    const dx = PITCH_HALF_L - PENALTY_SPOT_X;
    const dz = targetZ;
    const dist = Math.hypot(dx, dz) || 1;
    const spd = THREE.MathUtils.lerp(24, 38, THREE.MathUtils.clamp(pwr, 0.25, 1));
    const tFlight = dx / spd;
    const vy = (targetY - BALL_RADIUS + 0.5 * GRAVITY * tFlight * tFlight) / tFlight;

    this.ballVel.set((dx / dist) * spd, vy, (dz / dist) * spd);
    this.penTargetZ = targetZ;
    this.penTargetY = targetY;
    this.penShotPending = true;
    this.lastTouchedTeam = shooterTeam;
    this.lastTouchedPlayer = shooter;

    // Keeper dive decision
    let diveDir: -1 | 0 | 1 = 0;
    if (shooterTeam === 'opp') {
      diveDir = (this.penalty.keeperDive as -1 | 0 | 1);
    } else {
      const diffChance = this.settings.difficulty === 'amateur' ? 0.24 : this.settings.difficulty === 'pro' ? 0.42 : 0.58;
      if (Math.random() < diffChance) {
        diveDir = targetZ > 1.0 ? 1 : targetZ < -1.0 ? -1 : 0;
      } else {
        const opts: (-1 | 0 | 1)[] = [-1, 0, 1];
        diveDir = opts[Math.floor(Math.random() * 3)];
      }
    }
    keeper.diveDir = diveDir;
    keeper.diveTimer = diveDir === 0 ? 0 : 0.58;
    keeper.vz = diveDir * 6.8;

    this.bannerTitle = '';
    this.bannerSubtitle = '';
    efootballAudio.playKick(Math.max(0.75, pwr));
    efootballAudio.setCrowdExcitement(0.88);
    this.pushHud(true);
  }

  private resolvePenaltyOutcome(outcome: 'scored' | 'saved' | 'post' | 'miss') {
    this.penShotPending = false;
    this.penalty.lastOutcome = outcome;
    const wasUserShot = this.lastTouchedTeam === 'user';

    if (outcome === 'scored') {
      if (wasUserShot) {
        this.penalty.userScore += 1;
        this.penalty.userHistory.push('scored');
        if (!this.penalty.isShootout) { this.scoreU += 1; this.stats.userGoals += 1; }
      } else {
        this.penalty.oppScore += 1;
        this.penalty.oppHistory.push('scored');
        if (!this.penalty.isShootout) { this.scoreA += 1; this.stats.oppGoals += 1; }
      }
      this.bannerTitle = 'جوووول!';
      this.bannerSubtitle = this.penalty.shooterName;
      this.commentary = pickFares(wasUserShot ? 'goalUser' : 'goalOpp');
      const t = TEAMS[wasUserShot ? this.settings.userTeam : this.settings.oppTeam];
      this.spawnConfetti(PITCH_HALF_L - 1, 0, t.primaryColor, t.secondaryColor);
      efootballAudio.playGoalRoar();
      efootballAudio.speakFaresAwad(wasUserShot ? 'الله الله! هدف رائع من علامة الجزاء!' : 'هدف للمنافس من ضربة جزاء!', 'high');
    } else if (outcome === 'saved') {
      if (wasUserShot) this.penalty.userHistory.push('missed');
      else this.penalty.oppHistory.push('missed');
      this.bannerTitle = 'تصدي عالمي!';
      this.bannerSubtitle = this.penalty.keeperName;
      this.commentary = pickFares('penaltySaved');
      efootballAudio.playCrowdGasp();
      efootballAudio.playApplause(1.8);
      efootballAudio.speakFaresAwad('يتصدى يا ربااااه! الحارس يكتب التاريخ!', 'high');
    } else if (outcome === 'post') {
      if (wasUserShot) this.penalty.userHistory.push('missed');
      else this.penalty.oppHistory.push('missed');
      this.bannerTitle = 'في العارضة!';
      this.commentary = pickFares('post');
      efootballAudio.playPostClang();
      efootballAudio.playCrowdGasp();
    } else {
      if (wasUserShot) this.penalty.userHistory.push('missed');
      else this.penalty.oppHistory.push('missed');
      this.bannerTitle = 'خارج المرمى!';
      this.commentary = pickFares('penaltyMiss');
      efootballAudio.playCrowdGasp();
    }

    this.referee.signalTimer = 1.6;
    this.referee.cardType = 'none';
    this.penNextTurnTimer = 2.0;
    this.pushHud(true);
  }

  private advancePenaltyFlow() {
    if (!this.penalty.isShootout) {
      // Single in-match penalty -> return smoothly to normal match!
      this.penalty.active = false;
      this.resetKickoffPositions(this.penalty.lastOutcome === 'scored' ? (this.lastTouchedTeam === 'user' ? 'opp' : 'user') : 'user');
      this.phase = 'kickoff';
      this.phaseTimer = 1.1;
      this.bannerTitle = 'استئناف اللعب';
      this.bannerSubtitle = `${this.scoreU} - ${this.scoreA}`;
      efootballAudio.playWhistle('short');
      this.pushHud(true);
      return;
    }

    // Shootout progression check (5 rounds + sudden death)
    const uTaken = this.penalty.userHistory.length;
    const oTaken = this.penalty.oppHistory.length;
    const uS = this.penalty.userScore;
    const oS = this.penalty.oppScore;

    if (uTaken >= 5 && oTaken >= 5 && uTaken === oTaken && uS !== oS) {
      this.penalty.turn = 'done';
      this.penalty.winner = uS > oS ? 'user' : 'opp';
      this.bannerTitle = uS > oS ? 'فوز بركلات الترجيح!' : 'انتهت ركلات الترجيح';
      this.bannerSubtitle = `${uS} - ${oS}`;
      efootballAudio.playWhistle('fulltime');
      efootballAudio.speakFaresAwad(uS > oS ? 'مبروك الفوز التاريخي بركلات الترجيح!' : 'هارد لك! نهاية درامية لركلات الترجيح!', 'high');
      recordMatchResult(this.settings.userTeam, this.settings.oppTeam, uS, oS, this.settings.difficulty, this.settings.competition);
      this.pushHud(true);
      return;
    }

    // Early clinch before 5 rounds if mathematically impossible to catch up
    if (uTaken <= 5 && oTaken <= 5) {
      const uRem = 5 - uTaken;
      const oRem = 5 - oTaken;
      if (uS > oS + oRem || oS > uS + uRem) {
        this.penalty.turn = 'done';
        this.penalty.winner = uS > oS ? 'user' : 'opp';
        this.bannerTitle = uS > oS ? 'فوز بركلات الترجيح!' : 'انتهت ركلات الترجيح';
        this.bannerSubtitle = `${uS} - ${oS}`;
        efootballAudio.playWhistle('fulltime');
        recordMatchResult(this.settings.userTeam, this.settings.oppTeam, uS, oS, this.settings.difficulty, this.settings.competition);
        this.pushHud(true);
        return;
      }
    }

    if (uTaken > oTaken) {
      this.setupPenaltyKick('user_save');
    } else {
      this.penalty.round = uTaken + 1;
      this.setupPenaltyKick('user_shoot');
    }
    this.pushHud(true);
  }

  public continueSecondHalf() {
    if (this.phase !== 'halftime') return;
    efootballAudio.unlock();
    this.half = 2;
    this.clockSeconds = this.settings.duration / 2;
    this.stoppageMinutes = 3;
    this.resetKickoffPositions('opp');
    this.phase = 'kickoff';
    this.phaseTimer = 1.4;
    this.bannerTitle = 'الشوط الثاني';
    this.bannerSubtitle = `${this.scoreU} - ${this.scoreA}`;
    this.commentary = pickFares('secondHalf');
    efootballAudio.playWhistle('double');
    efootballAudio.setCrowdExcitement(0.36);
    efootballAudio.speakFaresAwad('ينطلق الشوط الثاني الآن! من سيحسم هذه القمة الكبيرة؟', 'high');
    this.pushHud(true);
  }

  public returnToMenu() {
    this.phase = 'menu';
    this.penalty = emptyPenaltyState();
    this.penTargetRing.visible = false;
    this.bannerTitle = '';
    this.bannerSubtitle = '';
    this.cardType = 'none';
    this.confettiMesh.visible = false;
    this.confettiActive = 0;
    efootballAudio.setCrowdExcitement(0.12);
    this.pushHud(true);
  }

  public togglePause() {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.pushHud(true);
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      this.lastFrameTime = performance.now();
      this.pushHud(true);
    }
  }

  public setMuted(muted: boolean) {
    this.settings.muted = muted;
    efootballAudio.setMuted(muted);
  }

  public setCommentatorVoice(enabled: boolean) {
    this.settings.commentatorVoice = enabled;
    efootballAudio.setVoiceEnabled(enabled);
  }

  public setCameraPreset(preset: CameraPreset) {
    this.settings.cameraPreset = preset;
  }

  public setTimeOfDay(mode: TimeOfDay) {
    this.settings.timeOfDay = mode;
    this.stadium?.applyTimeOfDay(mode, this.scene);
  }

  public setJoystick(input: JoyInput) {
    this.joyInput.x = input.x;
    this.joyInput.y = input.y;
    if (this.phase === 'penalty_shootout' || this.phase === 'penalty') {
      if (this.penalty.turn === 'user_shoot') {
        this.setPenaltyAim(input.x, 0.5 - input.y * 0.45);
      } else if (this.penalty.turn === 'user_save') {
        if (input.x > 0.35) this.setPenaltyKeeperDive(1);
        else if (input.x < -0.35) this.setPenaltyKeeperDive(-1);
        else this.setPenaltyKeeperDive(0);
      }
    }
  }

  public setSprintHeld(active: boolean) {
    this.sprintHeld = active;
  }

  public setChaseHeld(active: boolean) {
    this.chaseHeld = active;
    if (active && this.phase === 'playing' && this.ballOwner?.team !== 'user') {
      this.commentary = pickFares('chase');
    }
  }

  public applyRemoteInput(
    x: number,
    y: number,
    action?: 'pass' | 'through' | 'shoot' | 'blitz' | 'tackle' | 'switch'
  ) {
    this.remoteGuestInput.x = THREE.MathUtils.clamp(x, -1, 1);
    this.remoteGuestInput.y = THREE.MathUtils.clamp(y, -1, 1);
    if (!action || this.phase !== 'playing') return;
    // Let the remote guest drive the opponent striker when they have possession
    const oppCtrl = this.ballOwner?.team === 'opp' ? this.ballOwner : this.playersA[9];
    if (action === 'pass' && this.ballOwner?.team === 'opp') {
      const mate = this.playersA.find((m, i) => i > 0 && m !== oppCtrl);
      if (mate) {
        const dx = mate.root.position.x - oppCtrl.root.position.x;
        const dz = mate.root.position.z - oppCtrl.root.position.z;
        const d = Math.hypot(dx, dz) || 1;
        this.ballOwner = null;
        this.pickupCooldown = 0.16;
        this.ballVel.set((dx / d) * 23, 0.4, (dz / d) * 23);
        oppCtrl.kickTimer = 0.22;
        efootballAudio.playKick(0.5);
      }
    } else if ((action === 'shoot' || action === 'blitz') && this.ballOwner?.team === 'opp') {
      const sideZ = oppCtrl.root.position.z >= 0 ? -GOAL_HALF_W + 0.6 : GOAL_HALF_W - 0.6;
      const dx = -PITCH_HALF_L - oppCtrl.root.position.x;
      const dz = sideZ - oppCtrl.root.position.z;
      const d = Math.hypot(dx, dz) || 1;
      const isBlitz = action === 'blitz';
      this.ballOwner = null;
      this.pickupCooldown = 0.22;
      this.ballVel.set((dx / d) * (isBlitz ? 34 : 36), isBlitz ? 6.8 : 4.1, (dz / d) * (isBlitz ? 34 : 36));
      if (isBlitz) {
        this.ballSpinY = sideZ > 0 ? -15 : 15;
        this.blitzActive = true;
        this.blitzTrailPts = [this.ballPos.clone()];
      }
      oppCtrl.kickTimer = 0.24;
      efootballAudio.playKick(0.88);
    }
  }

  public getNetworkSnapshot() {
    return {
      bx: Number(this.ballPos.x.toFixed(2)),
      by: Number(this.ballPos.y.toFixed(2)),
      bz: Number(this.ballPos.z.toFixed(2)),
      scoreU: this.scoreU,
      scoreA: this.scoreA,
      clockSeconds: Number(this.clockSeconds.toFixed(2)),
      half: this.half,
      phase: this.phase,
      bannerTitle: this.bannerTitle,
      bannerSubtitle: this.bannerSubtitle,
      pU: this.playersU.flatMap((p) => [
        Number(p.root.position.x.toFixed(2)),
        Number(p.root.position.z.toFixed(2)),
        Number(p.facing.toFixed(2)),
      ]),
      pA: this.playersA.flatMap((p) => [
        Number(p.root.position.x.toFixed(2)),
        Number(p.root.position.z.toFixed(2)),
        Number(p.facing.toFixed(2)),
      ]),
    };
  }

  public applyNetworkSnapshot(snap: {
    bx: number; by: number; bz: number;
    scoreU: number; scoreA: number; clockSeconds: number; half: 1 | 2;
    phase: MatchPhase; bannerTitle: string; bannerSubtitle: string;
    pU: number[]; pA: number[];
  }) {
    this.guestNetSnap = snap;
    this.scoreU = snap.scoreU;
    this.scoreA = snap.scoreA;
    this.clockSeconds = snap.clockSeconds;
    this.half = snap.half;
    if (this.phase !== 'menu' && this.phase !== 'loading') {
      this.phase = snap.phase;
    }
    this.bannerTitle = snap.bannerTitle;
    this.bannerSubtitle = snap.bannerSubtitle;
  }

  private getMoveVector(): { x: number; z: number } {
    let mx = this.joyInput.x;
    let mz = this.joyInput.y;
    if (this.keys.has('w') || this.keys.has('arrowup')) mz -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) mz += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) mx -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) mx += 1;
    const len = Math.hypot(mx, mz);
    if (len > 1) { mx /= len; mz /= len; }
    return { x: mx, z: mz };
  }

  public triggerPass(isThrough = false) {
    // Allow user to execute pending user Throw-In or Corner immediately!
    if ((this.phase === 'throwin' || this.phase === 'corner') && this.setPieceUserAction) {
      this.executeActiveSetPiece();
      return;
    }
    if (this.phase !== 'playing') return;
    efootballAudio.unlock();
    if (!this.ballOwner || this.ballOwner.team !== 'user') {
      this.triggerSwitch();
      return;
    }
    const passer = this.ballOwner;
    const aim = this.getMoveVector();
    const hasStick = Math.hypot(aim.x, aim.z) >= 0.16;
    const ax = hasStick ? aim.x : Math.cos(passer.facing);
    const az = hasStick ? aim.z : Math.sin(passer.facing);

    let bestIdx = -1;
    let bestScore = -Infinity;
    this.playersU.forEach((mate, i) => {
      if (mate === passer) return;
      const dx = mate.root.position.x - passer.root.position.x;
      const dz = mate.root.position.z - passer.root.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 2.0 || dist > 62) return;
      const dot = (dx / dist) * ax + (dz / dist) * az;
      const coneBonus = hasStick ? dot * 38 : dot * 18;
      const dirBonus = isThrough ? (dx > 2.5 ? 14 : -5) : dx > -2 ? 6 : -3;
      const score = coneBonus - dist * 0.24 + dirBonus;
      if (score > bestScore) { bestScore = score; bestIdx = i; }
    });
    // Fallback to nearest outfield teammate so passes never silently fail
    if (bestIdx === -1) {
      let minDist = Infinity;
      this.playersU.forEach((mate, i) => {
        if (mate === passer || mate.isKeeper) return;
        const d = mate.root.position.distanceTo(passer.root.position);
        if (d < minDist) { minDist = d; bestIdx = i; }
      });
    }
    if (bestIdx === -1) return;

    const target = this.playersU[bestIdx];
    const leadX = isThrough ? 5.6 : 1.15;
    const targetX = THREE.MathUtils.clamp(target.root.position.x + leadX + target.vx * 0.18, -PITCH_HALF_L + 3, PITCH_HALF_L - 2.2);
    const targetZ = THREE.MathUtils.clamp(target.root.position.z + target.vz * 0.18, -PITCH_HALF_W + 2, PITCH_HALF_W - 2);
    const tx = targetX - passer.root.position.x;
    const tz = targetZ - passer.root.position.z;
    const dist = Math.hypot(tx, tz) || 1;
    const spd = THREE.MathUtils.clamp((isThrough ? 22 : 19) + dist * 0.44, 19, 35);
    const loft = isThrough ? (dist > 15 ? 2.5 : 0.9) : dist > 22 ? 2.2 : 0.2;

    this.ballOwner = null;
    this.ballSpinY = 0;
    this.blitzActive = false;
    this.pickupCooldown = 0.13;
    this.passTargetIdx = bestIdx;
    this.passTargetTimer = 1.65;
    this.lastTouchedTeam = 'user';
    this.lastTouchedPlayer = passer;
    this.ballVel.set((tx / dist) * spd, loft, (tz / dist) * spd);
    passer.kickTimer = 0.24;
    passer.facing = Math.atan2(tz, tx);
    this.selIndex = bestIdx;
    this.stats.userPasses += 1;
    this.commentary = pickFares(isThrough ? 'through' : 'pass');
    efootballAudio.playKick(isThrough ? 0.65 : 0.5);
    if (isThrough) efootballAudio.speakFaresAwad('بينية قاتلة في المساحة!', 'normal');
  }

  public triggerBlitzShot() {
    if (this.phase !== 'playing' || !this.ballOwner || this.ballOwner.team !== 'user') return;
    efootballAudio.unlock();
    const shooter = this.ballOwner;
    // Curve dramatically around the keeper toward the far top corner
    const sideZ = shooter.root.position.z >= 0 ? -GOAL_HALF_W + 0.55 : GOAL_HALF_W - 0.55;
    const dx = PITCH_HALF_L - shooter.root.position.x;
    // Offset initial velocity outward so Magnus curve whips it back into the top corner
    const outwardZ = sideZ > 0 ? sideZ + 5.4 : sideZ - 5.4;
    const dz = outwardZ - shooter.root.position.z;
    const dist = Math.hypot(dx, dz) || 1;
    const spd = THREE.MathUtils.clamp(31 + dist * 0.14, 32, 39);
    const loft = THREE.MathUtils.clamp(6.8 + dist * 0.04, 6.8, 9.0);

    this.ballOwner = null;
    this.pickupCooldown = 0.22;
    this.lastTouchedTeam = 'user';
    this.lastTouchedPlayer = shooter;
    this.ballVel.set((dx / dist) * spd, loft, (dz / dist) * spd);
    this.ballSpinY = sideZ > 0 ? -17.5 : 17.5;
    this.blitzActive = true;
    this.blitzTrailPts = [this.ballPos.clone()];
    this.blitzHalo.visible = true;
    this.blitzTrail.visible = true;
    shooter.kickTimer = 0.28;
    shooter.facing = Math.atan2(dz, dx);
    this.stats.userShots += 1;
    this.stats.userShotsOnTarget += 1;
    this.camShake = 0.26;
    this.cheerAmount = Math.max(this.cheerAmount, 0.78);
    this.commentary = pickFares('blitz');
    efootballAudio.playKick(0.95);
    efootballAudio.setCrowdExcitement(0.88);
    efootballAudio.speakFaresAwad('بلتز كيرلر خيالي! يا ربااااه على الدوران!', 'high');
    this.pushHud(true);
  }

  public beginShotCharge() {
    if (this.phase === 'penalty_shootout' || this.phase === 'penalty') {
      this.startPenaltyCharge();
      return;
    }
    if ((this.phase === 'throwin' || this.phase === 'corner') && this.setPieceUserAction) {
      this.executeActiveSetPiece();
      return;
    }
    if (this.phase !== 'playing') return;
    efootballAudio.unlock();
    if (this.ballOwner?.team === 'user') {
      this.shotCharging = true;
      this.shotCharge = 0.18;
    } else {
      this.triggerSteal();
    }
  }

  public releaseShot(overridePower?: number) {
    if (this.phase === 'penalty_shootout' || this.phase === 'penalty') {
      this.releasePenaltyShot();
      return;
    }
    const power = overridePower ?? (this.shotCharging ? this.shotCharge : 0.74);
    this.shotCharging = false;
    this.shotCharge = 0;
    if (this.phase !== 'playing' || !this.ballOwner || this.ballOwner.team !== 'user') return;

    const shooter = this.ballOwner;
    const aim = this.getMoveVector();
    const aimZ = THREE.MathUtils.clamp(
      shooter.root.position.z * 0.22 + aim.z * 4.4 + (Math.random() - 0.5) * 0.8,
      -GOAL_HALF_W + 0.5,
      GOAL_HALF_W - 0.5
    );
    const dx = PITCH_HALF_L - shooter.root.position.x;
    const dz = aimZ - shooter.root.position.z;
    const dist = Math.hypot(dx, dz) || 1;

    const spd = THREE.MathUtils.lerp(28, 44, THREE.MathUtils.clamp(power, 0.2, 1));
    const loft = THREE.MathUtils.lerp(2.0, 6.2, THREE.MathUtils.clamp(power, 0.2, 1));

    this.ballOwner = null;
    this.pickupCooldown = 0.22;
    this.lastTouchedTeam = 'user';
    this.lastTouchedPlayer = shooter;
    this.ballVel.set((dx / dist) * spd, loft, (dz / dist) * spd);
    shooter.kickTimer = 0.24;
    shooter.facing = Math.atan2(dz, dx);
    this.stats.userShots += 1;
    if (Math.abs(aimZ) < GOAL_HALF_W) this.stats.userShotsOnTarget += 1;
    this.camShake = 0.24 * power;
    this.cheerAmount = Math.max(this.cheerAmount, 0.55);
    this.commentary = pickFares('shot');
    efootballAudio.playKick(Math.max(0.75, power));
    efootballAudio.setCrowdExcitement(0.72);
    efootballAudio.speakFaresAwad('يسدد يا ربااااه!', 'normal');
  }

  public triggerSteal() {
    if (this.phase !== 'playing') return;
    efootballAudio.unlock();
    const p = this.playersU[this.selIndex];
    if (this.ballOwner?.team === 'opp' && p.root.position.distanceTo(this.ballOwner.root.position) < 3.8) {
      this.ballOwner.tackleTimer = 0.16;
      this.ballOwner = p;
      this.lastTouchedTeam = 'user';
      this.lastTouchedPlayer = p;
      this.pickupCooldown = 0.25;
      this.stats.userTackles += 1;
      this.commentary = pickFares('steal');
      efootballAudio.playTackle();
      return;
    }
    const dx = this.ballPos.x - p.root.position.x;
    const dz = this.ballPos.z - p.root.position.z;
    const d = Math.hypot(dx, dz) || 1;
    p.root.position.x += (dx / d) * 1.1;
    p.root.position.z += (dz / d) * 1.1;
    p.facing = Math.atan2(dz, dx);
  }

  public triggerTackle() {
    if (this.phase !== 'playing') return;
    efootballAudio.unlock();
    const p = this.playersU[this.selIndex];
    if (p.tackleTimer > 0) return;

    const dx = this.ballPos.x - p.root.position.x;
    const dz = this.ballPos.z - p.root.position.z;
    const d = Math.hypot(dx, dz) || 1;
    p.facing = Math.atan2(dz, dx);
    p.vx = (dx / d) * 17;
    p.vz = (dz / d) * 17;
    p.tackleTimer = 0.44;
    efootballAudio.playTackle();

    if (this.ballOwner?.team === 'opp' && p.root.position.distanceTo(this.ballOwner.root.position) < 5.0) {
      if (Math.random() < 0.72) {
        this.ballOwner = p;
        this.lastTouchedTeam = 'user';
        this.lastTouchedPlayer = p;
        this.pickupCooldown = 0.25;
        this.stats.userTackles += 1;
        this.commentary = pickFares('tackle');
      } else {
        this.stats.userFouls += 1;
        const inOwnBox = p.root.position.x < -(PITCH_HALF_L - BOX_DEPTH) && Math.abs(p.root.position.z) < BOX_HALF_W;
        const showYellow = Math.random() < 0.52;
        if (showYellow) this.stats.userYellows += 1;

        this.referee.root.position.set(p.root.position.x + 2.4, 0, p.root.position.z + 2.4);
        this.referee.facing = Math.atan2(p.root.position.z - this.referee.root.position.z, p.root.position.x - this.referee.root.position.x);
        this.referee.signalTimer = 1.9;
        this.referee.cardType = showYellow ? 'yellow' : 'none';
        this.cardType = showYellow ? 'yellow' : 'none';

        efootballAudio.playWhistle('foul');
        efootballAudio.playCrowdGasp();
        this.pendingSetPiecePos.set(p.root.position.x, BALL_RADIUS, p.root.position.z);
        this.phase = 'foul';
        this.phaseTimer = 1.7;
        this.bannerTitle = inOwnBox ? 'ضربة جزاء!' : showYellow ? 'بطاقة صفراء' : 'خطأ / فاول';
        this.bannerSubtitle = TEAMS[this.settings.oppTeam]?.arabicName || this.settings.oppTeam;
        this.commentary = pickFares(inOwnBox ? 'penalty' : showYellow ? 'yellow' : 'foul');
        efootballAudio.speakFaresAwad(
          inOwnBox
            ? 'ضربة جزاء! يا الله على لحظة الحسم!'
            : showYellow
            ? 'بطاقة صفراء من حكم المباراة!'
            : 'صافرة الحكم! خطأ وركلة حرة!',
          'high'
        );
      }
    }
  }

  private awardThrowIn(sideZ: number, xPos: number) {
    const team: 'user' | 'opp' = this.lastTouchedTeam === 'user' ? 'opp' : 'user';
    this.ballOwner = null;
    this.ballVel.set(0, 0, 0);
    this.pendingSetPiecePos.set(THREE.MathUtils.clamp(xPos, -PITCH_HALF_L + 4, PITCH_HALF_L - 4), 1.65, sideZ * (PITCH_HALF_W + 0.5));
    this.ballPos.copy(this.pendingSetPiecePos);
    this.setPieceTeam = team;
    this.setPieceUserAction = team === 'user';
    this.phase = 'throwin';
    this.phaseTimer = team === 'user' ? 3.5 : 1.4;
    this.cardType = 'none';
    this.bannerTitle = 'رمية تماس';
    this.bannerSubtitle = TEAMS[team === 'user' ? this.settings.userTeam : this.settings.oppTeam]?.arabicName || '';
    this.commentary = pickFares('throwin');

    // Linesman flags at exact spot
    const lm = sideZ < 0 ? this.linesmanTop : this.linesmanBot;
    lm.root.position.set(this.pendingSetPiecePos.x, 0, sideZ * (PITCH_HALF_W + 1.4));
    lm.signalTimer = 1.6;

    const taker = team === 'user' ? this.playersU[1] : this.playersA[1];
    taker.root.position.set(this.pendingSetPiecePos.x, 0, sideZ * (PITCH_HALF_W + 0.8));
    taker.facing = sideZ < 0 ? Math.PI / 2 : -Math.PI / 2;
    taker.throwTimer = 1.2;
    if (team === 'user') this.selIndex = 1;

    efootballAudio.playWhistle('short');
    this.pushHud(true);
  }

  private awardCornerKick(endSideX: number, sideZ: number) {
    const attackingTeam: 'user' | 'opp' = endSideX > 0 ? 'user' : 'opp';
    if (attackingTeam === 'user') this.stats.userCorners += 1;
    else this.stats.oppCorners += 1;

    this.ballOwner = null;
    this.ballVel.set(0, 0, 0);
    const cx = endSideX * (PITCH_HALF_L - 0.6);
    const cz = sideZ * (PITCH_HALF_W - 0.6);
    this.pendingSetPiecePos.set(cx, BALL_RADIUS, cz);
    this.ballPos.copy(this.pendingSetPiecePos);
    this.setPieceTeam = attackingTeam;
    this.setPieceUserAction = attackingTeam === 'user';
    this.phase = 'corner';
    this.phaseTimer = attackingTeam === 'user' ? 4.0 : 1.7;
    this.cardType = 'none';
    this.bannerTitle = 'ضربة ركنية';
    this.bannerSubtitle = TEAMS[attackingTeam === 'user' ? this.settings.userTeam : this.settings.oppTeam]?.arabicName || '';
    this.commentary = pickFares('corner');
    this.cheerAmount = 0.6;

    const taker = attackingTeam === 'user' ? this.playersU[8] : this.playersA[8];
    taker.root.position.set(cx, 0, cz);
    taker.facing = Math.atan2(-cz, endSideX * (PITCH_HALF_L - 9) - cx);
    if (attackingTeam === 'user') this.selIndex = 8;

    // Pack strikers & defenders inside the penalty box!
    const atkList = attackingTeam === 'user' ? this.playersU : this.playersA;
    [9, 10, 7, 6].forEach((idx, k) => {
      atkList[idx].root.position.set(endSideX * (PITCH_HALF_L - 8 - k * 2.5), 0, -6 + k * 4.2);
    });

    efootballAudio.playWhistle('short');
    efootballAudio.setCrowdExcitement(0.68);
    efootballAudio.speakFaresAwad('ضربة ركنية! خطورة كبيرة داخل منطقة الجزاء!', 'normal');
    this.pushHud(true);
  }

  private awardGoalKick(endSideX: number) {
    const gkTeam: 'user' | 'opp' = endSideX > 0 ? 'opp' : 'user';
    const gk = gkTeam === 'user' ? this.playersU[0] : this.playersA[0];
    this.ballOwner = gk;
    this.ballPos.set(endSideX * (PITCH_HALF_L - 5.5), BALL_RADIUS, 0);
    gk.root.position.set(endSideX * (PITCH_HALF_L - 5.5), 0, 0);
    this.phase = 'goalkick';
    this.phaseTimer = 1.2;
    this.bannerTitle = 'ضربة مرمى';
    this.bannerSubtitle = TEAMS[gkTeam === 'user' ? this.settings.userTeam : this.settings.oppTeam]?.arabicName || '';
    this.commentary = pickFares('goalkick');
    efootballAudio.playWhistle('short');
    this.pushHud(true);
  }

  private executeActiveSetPiece() {
    this.setPieceUserAction = false;
    this.bannerTitle = '';
    this.bannerSubtitle = '';

    if (this.phase === 'throwin') {
      const taker = this.setPieceTeam === 'user' ? this.playersU[1] : this.playersA[1];
      const list = this.setPieceTeam === 'user' ? this.playersU : this.playersA;
      const target = list[5] || list[6];
      const dx = target.root.position.x - this.ballPos.x;
      const dz = target.root.position.z - this.ballPos.z;
      const dist = Math.hypot(dx, dz) || 1;
      this.ballVel.set((dx / dist) * 16, 4.8, (dz / dist) * 16);
      taker.throwTimer = 0.25;
      this.pickupCooldown = 0.2;
      this.lastTouchedTeam = this.setPieceTeam;
      this.phase = 'playing';
      efootballAudio.playThrowIn();
    } else if (this.phase === 'corner') {
      const endSideX = this.pendingSetPiecePos.x > 0 ? 1 : -1;
      const boxTargetX = endSideX * (PITCH_HALF_L - 9.5);
      const boxTargetZ = (Math.random() - 0.5) * 9.5;
      const dx = boxTargetX - this.ballPos.x;
      const dz = boxTargetZ - this.ballPos.z;
      const dist = Math.hypot(dx, dz) || 1;
      this.ballVel.set((dx / dist) * 24, 9.2, (dz / dist) * 24);
      this.pickupCooldown = 0.24;
      this.lastTouchedTeam = this.setPieceTeam;
      this.phase = 'playing';
      efootballAudio.playKick(0.82);
      efootballAudio.speakFaresAwad('عرضية خطيرة داخل منطقة الجزاء!', 'normal');
    }
    this.pushHud(true);
  }

  public triggerSwitch() {
    let best = -1;
    let bd = Infinity;
    this.playersU.forEach((p, i) => {
      if (i === this.selIndex || p.isKeeper) return;
      const d = Math.hypot(p.root.position.x - this.ballPos.x, p.root.position.z - this.ballPos.z);
      if (d < bd) { bd = d; best = i; }
    });
    if (best !== -1) this.selIndex = best;
  }

  private spawnConfetti(x: number, z: number, primary: number, secondary: number) {
    this.confettiMesh.visible = true;
    this.confettiActive = 3.2;
    const cols = [primary, secondary, 0xffd900, 0xffffff];
    const c = new THREE.Color();
    for (let i = 0; i < CONFETTI_COUNT; i++) {
      _cfPos.set(x + (Math.random() - 0.5) * 6, 1.5 + Math.random() * 2.5, z + (Math.random() - 0.5) * 8);
      _cfEuler.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      _cfQuat.setFromEuler(_cfEuler);
      _cfMat.compose(_cfPos, _cfQuat, _cfScale);
      this.confettiMesh.setMatrixAt(i, _cfMat);
      c.setHex(cols[i % cols.length]);
      this.confettiMesh.setColorAt(i, c);
      this.confettiVel[i * 3] = (Math.random() - 0.5) * 10;
      this.confettiVel[i * 3 + 1] = 6 + Math.random() * 9;
      this.confettiVel[i * 3 + 2] = (Math.random() - 0.5) * 10;
    }
    this.confettiMesh.instanceMatrix.needsUpdate = true;
    if (this.confettiMesh.instanceColor) this.confettiMesh.instanceColor.needsUpdate = true;
  }

  private handleGoal(scoringTeam: 'user' | 'opp') {
    const scorer = this.lastTouchedPlayer;
    this.lastScorer = scorer ? scorer.name : '';
    this.lastScorerTeam = scoringTeam;

    if (scoringTeam === 'user') {
      const tAr = TEAMS[this.settings.userTeam]?.arabicName || this.settings.userTeam;
      this.scoreU += 1;
      this.stats.userGoals += 1;
      this.bannerTitle = 'جوووول!';
      this.bannerSubtitle = `${this.lastScorer} · ${tAr}`;
      this.commentary = pickFares('goalUser');
      const t = TEAMS[this.settings.userTeam];
      this.spawnConfetti(PITCH_HALF_L - 1.5, 0, t.primaryColor, t.secondaryColor);
      efootballAudio.speakFaresAwad(`الله الله الله! يا ربااااه! ${this.lastScorer} يسجل هدفاً للتاريخ لصالح ${tAr}!`, 'high');
    } else {
      const tAr = TEAMS[this.settings.oppTeam]?.arabicName || this.settings.oppTeam;
      this.scoreA += 1;
      this.stats.oppGoals += 1;
      this.bannerTitle = 'هدف';
      this.bannerSubtitle = `${this.lastScorer} · ${tAr}`;
      this.commentary = pickFares('goalOpp');
      const t = TEAMS[this.settings.oppTeam];
      this.spawnConfetti(-PITCH_HALF_L + 1.5, 0, t.primaryColor, t.secondaryColor);
      efootballAudio.speakFaresAwad(`يا إلهي! هدف لصالح ${tAr}! لكن المباراة لم تنتهِ بعد!`, 'high');
    }

    this.referee.signalTimer = 2.0;
    this.referee.cardType = 'none';
    this.ballOwner = null;
    this.phase = 'goal';
    this.phaseTimer = 2.75;
    this.cheerAmount = 1.0;
    this.camShake = 0.38;
    efootballAudio.playWhistle('short');
    efootballAudio.playGoalRoar();
    this.pushHud(true);
  }

  private updateOfficials(dt: number) {
    // Referee jogs intelligently diagonally behind the play
    const rx = THREE.MathUtils.clamp(this.ballPos.x * 0.85 - 5.5, -PITCH_HALF_L + 8, PITCH_HALF_L - 8);
    const rz = THREE.MathUtils.clamp(this.ballPos.z * 0.72 - 8.5, -PITCH_HALF_W + 4, PITCH_HALF_W - 4);
    const rdx = rx - this.referee.root.position.x;
    const rdz = rz - this.referee.root.position.z;
    const rd = Math.hypot(rdx, rdz);
    if (rd > 1.2 && this.phase === 'playing') {
      const sp = Math.min(7.5, rd * 1.6);
      this.referee.vx = THREE.MathUtils.damp(this.referee.vx, (rdx / rd) * sp, 6, dt);
      this.referee.vz = THREE.MathUtils.damp(this.referee.vz, (rdz / rd) * sp, 6, dt);
      this.referee.root.position.x += this.referee.vx * dt;
      this.referee.root.position.z += this.referee.vz * dt;
    } else {
      this.referee.vx = THREE.MathUtils.damp(this.referee.vx, 0, 8, dt);
      this.referee.vz = THREE.MathUtils.damp(this.referee.vz, 0, 8, dt);
    }
    this.referee.facing = Math.atan2(this.ballPos.z - this.referee.root.position.z, this.ballPos.x - this.referee.root.position.x);
    animateOfficial(this.referee, dt, this.elapsed);

    // Two Linesmen track ball X along the top & bottom touchlines
    [this.linesmanTop, this.linesmanBot].forEach((lm, idx) => {
      const tx = THREE.MathUtils.clamp(this.ballPos.x * 0.9, -PITCH_HALF_L + 3, PITCH_HALF_L - 3);
      const dx = tx - lm.root.position.x;
      if (Math.abs(dx) > 0.6) {
        lm.vx = THREE.MathUtils.clamp(dx * 2.8, -8, 8);
        lm.root.position.x += lm.vx * dt;
      } else {
        lm.vx = 0;
      }
      lm.facing = idx === 0 ? Math.PI / 2 : -Math.PI / 2;
      animateOfficial(lm, dt, this.elapsed);
    });
  }

  private stepSimulation(dt: number) {
    this.cheerAmount = THREE.MathUtils.damp(this.cheerAmount, 0, 0.72, dt);
    this.camShake = THREE.MathUtils.damp(this.camShake, 0, 8, dt);

    if (this.confettiActive > 0) {
      this.confettiActive -= dt;
      for (let i = 0; i < CONFETTI_COUNT; i++) {
        this.confettiMesh.getMatrixAt(i, _cfMat);
        _cfMat.decompose(_cfPos, _cfQuat, _cfScale);
        this.confettiVel[i * 3 + 1] -= 11 * dt;
        _cfPos.x += this.confettiVel[i * 3] * dt;
        _cfPos.y = Math.max(0.08, _cfPos.y + this.confettiVel[i * 3 + 1] * dt);
        _cfPos.z += this.confettiVel[i * 3 + 2] * dt;
        _cfEuler.setFromQuaternion(_cfQuat);
        _cfEuler.x += 5 * dt; _cfEuler.y += 4 * dt;
        _cfQuat.setFromEuler(_cfEuler);
        _cfMat.compose(_cfPos, _cfQuat, _cfScale);
        this.confettiMesh.setMatrixAt(i, _cfMat);
      }
      this.confettiMesh.instanceMatrix.needsUpdate = true;
      if (this.confettiActive <= 0) this.confettiMesh.visible = false;
    }

    if (this.phase === 'paused' || this.phase === 'halftime' || this.phase === 'fulltime') return;

    this.updateOfficials(dt);

    if (this.phase === 'menu' || this.phase === 'loading') {
      this.playersU.forEach((p) => animateProPlayer(p, dt, this.elapsed, false));
      this.playersA.forEach((p) => animateProPlayer(p, dt, this.elapsed, false));
      return;
    }

    // Online Guest Mode: interpolate smoothly from Host's authoritative WebSocket snapshot
    if (this.isOnlineGuest && this.guestNetSnap) {
      const s = this.guestNetSnap;
      this.ballPos.x = THREE.MathUtils.damp(this.ballPos.x, s.bx, 16, dt);
      this.ballPos.y = THREE.MathUtils.damp(this.ballPos.y, s.by, 16, dt);
      this.ballPos.z = THREE.MathUtils.damp(this.ballPos.z, s.bz, 16, dt);
      this.ball.position.copy(this.ballPos);
      this.ballShadow.position.set(this.ballPos.x, 0.04, this.ballPos.z);
      this.playersU.forEach((p, i) => {
        const px = s.pU[i * 3]; const pz = s.pU[i * 3 + 1]; const pf = s.pU[i * 3 + 2];
        if (typeof px === 'number') {
          p.vx = (px - p.root.position.x) * 8;
          p.vz = (pz - p.root.position.z) * 8;
          p.root.position.x = THREE.MathUtils.damp(p.root.position.x, px, 14, dt);
          p.root.position.z = THREE.MathUtils.damp(p.root.position.z, pz, 14, dt);
          p.facing = pf ?? p.facing;
        }
        animateProPlayer(p, dt, this.elapsed, false);
      });
      this.playersA.forEach((p, i) => {
        const px = s.pA[i * 3]; const pz = s.pA[i * 3 + 1]; const pf = s.pA[i * 3 + 2];
        if (typeof px === 'number') {
          p.vx = (px - p.root.position.x) * 8;
          p.vz = (pz - p.root.position.z) * 8;
          p.root.position.x = THREE.MathUtils.damp(p.root.position.x, px, 14, dt);
          p.root.position.z = THREE.MathUtils.damp(p.root.position.z, pz, 14, dt);
          p.facing = pf ?? p.facing;
        }
        animateProPlayer(p, dt, this.elapsed, i === 9);
      });
      return;
    }

    // PENALTY & PENALTY SHOOTOUT FLOW
    if (this.phase === 'penalty_shootout' || this.phase === 'penalty') {
      if (this.penalty.turn === 'user_shoot' && this.penalty.charging) {
        this.penalty.power = Math.min(1, this.penalty.power + dt * 1.15);
      }
      if (this.penalty.turn === 'user_save' && !this.penShotPending && this.penNextTurnTimer <= 0) {
        this.penAiShootTimer -= dt;
        if (this.penAiShootTimer <= 0) {
          this.penalty.turn = 'resolving';
          const shooterIdx = 6 + ((this.penalty.round - 1) % 5);
          const shooter = this.playersA[shooterIdx];
          const keeper = this.playersU[0];
          shooter.root.position.x = PENALTY_SPOT_X - 0.85;
          shooter.kickTimer = 0.26;
          const tz = (Math.random() - 0.5) * (GOAL_HALF_W * 1.65);
          const ty = 0.55 + Math.random() * (GOAL_HEIGHT - 1.1);
          this.executePenaltyStrike(shooter, keeper, tz, ty, 0.72 + Math.random() * 0.2, 'opp');
        }
      }
      if (this.penShotPending) {
        this.ballVel.y -= GRAVITY * dt;
        this.ballPos.addScaledVector(this.ballVel, dt);
        this.ball.position.copy(this.ballPos);
        this.ballShadow.position.set(this.ballPos.x, 0.04, this.ballPos.z);

        const gk = this.lastTouchedTeam === 'user' ? this.playersA[0] : this.playersU[0];
        gk.root.position.z = THREE.MathUtils.clamp(gk.root.position.z + gk.vz * dt, -GOAL_HALF_W + 0.5, GOAL_HALF_W - 0.5);

        if (this.ballPos.x >= PITCH_HALF_L - 0.35) {
          const hitKeeper = Math.abs(this.ballPos.z - gk.root.position.z) < (gk.diveTimer > 0 ? 1.85 : 1.05) && this.ballPos.y < GOAL_HEIGHT;
          if (hitKeeper) {
            this.ballVel.x = -this.ballVel.x * 0.55;
            this.ballVel.z += (Math.random() - 0.5) * 6;
            this.resolvePenaltyOutcome('saved');
          } else if (Math.abs(this.ballPos.y - GOAL_HEIGHT) < 0.28 && Math.abs(this.ballPos.z) <= GOAL_HALF_W) {
            this.resolvePenaltyOutcome('post');
          } else if (Math.abs(this.ballPos.z) >= GOAL_HALF_W - 0.1 || this.ballPos.y > GOAL_HEIGHT) {
            this.resolvePenaltyOutcome('miss');
          } else {
            this.ballVel.x *= 0.22;
            this.ballVel.z *= 0.22;
            this.resolvePenaltyOutcome('scored');
          }
        }
      } else if (this.penNextTurnTimer > 0) {
        this.penNextTurnTimer -= dt;
        if (this.penNextTurnTimer <= 0) {
          this.advancePenaltyFlow();
        }
      }

      this.playersU.forEach((p, i) => animateProPlayer(p, dt, this.elapsed, i === this.selIndex && this.penalty.turn === 'user_shoot'));
      this.playersA.forEach((p) => animateProPlayer(p, dt, this.elapsed, false));
      return;
    }

    // SET-PIECE TRANSIENT STATES
    if (
      this.phase === 'kickoff' ||
      this.phase === 'goal' ||
      this.phase === 'foul' ||
      this.phase === 'throwin' ||
      this.phase === 'corner' ||
      this.phase === 'goalkick'
    ) {
      this.phaseTimer -= dt;
      if (this.phase === 'goal') this.updateLooseBall(dt, true);
      this.playersU.forEach((p, i) => animateProPlayer(p, dt, this.elapsed, i === this.selIndex));
      this.playersA.forEach((p) => animateProPlayer(p, dt, this.elapsed, false));

      if (this.phaseTimer <= 0) {
        this.cardType = 'none';
        if (this.phase === 'goal') {
          this.resetKickoffPositions(this.lastScorerTeam === 'user' ? 'opp' : 'user');
          this.phase = 'kickoff';
          this.phaseTimer = 1.05;
          this.bannerTitle = 'بداية اللعب';
          this.bannerSubtitle = `${this.scoreU} - ${this.scoreA}`;
          efootballAudio.playWhistle('short');
        } else if (this.phase === 'foul') {
          if (this.bannerTitle.includes('ضربة جزاء')) {
            this.penalty = emptyPenaltyState();
            this.penalty.active = true;
            this.penalty.isShootout = false;
            this.phase = 'penalty';
            this.setupPenaltyKick('user_save');
          } else {
            const tk = this.playersA[7];
            tk.root.position.set(this.pendingSetPiecePos.x, 0, this.pendingSetPiecePos.z);
            this.ballOwner = tk;
            this.ballPos.copy(this.pendingSetPiecePos);
            this.oppPassCooldown = 0.5;
            this.phase = 'playing';
            this.bannerTitle = '';
            this.bannerSubtitle = '';
            efootballAudio.playWhistle('short');
          }
        } else if (this.phase === 'throwin' || this.phase === 'corner') {
          this.executeActiveSetPiece();
        } else if (this.phase === 'goalkick') {
          this.phase = 'playing';
          this.bannerTitle = '';
          this.bannerSubtitle = '';
        } else {
          this.phase = 'playing';
          this.bannerTitle = '';
          this.bannerSubtitle = '';
        }
        this.pushHud(true);
      }
      return;
    }

    // ACTIVE 11v11 MATCH CLOCK
    this.clockSeconds += dt;
    const halfDur = this.settings.duration / 2;
    const stoppageSec = (this.stoppageMinutes / 90) * this.settings.duration;

    if (this.half === 1 && this.clockSeconds >= halfDur + stoppageSec) {
      this.clockSeconds = halfDur;
      this.phase = 'halftime';
      this.bannerTitle = 'استراحة الشوط الأول';
      this.bannerSubtitle = `${this.scoreU} - ${this.scoreA}`;
      this.commentary = pickFares('halftime');
      efootballAudio.playWhistle('double');
      efootballAudio.setCrowdExcitement(0.24);
      efootballAudio.speakFaresAwad('صافرة نهاية الشوط الأول! استراحة قبل شوط ثانٍ ناري!', 'high');
      this.pushHud(true);
      return;
    }

    if (this.half === 2 && this.clockSeconds >= this.settings.duration + stoppageSec) {
      this.clockSeconds = this.settings.duration;
      this.phase = 'fulltime';
      this.commentary = pickFares('fulltime');
      efootballAudio.playWhistle('fulltime');
      efootballAudio.playApplause(2.6);
      efootballAudio.setCrowdExcitement(0.56);
      efootballAudio.speakFaresAwad(`صافرة النهاية! انتهت المباراة بنتيجة ${this.scoreU} مقابل ${this.scoreA}!`, 'high');
      recordMatchResult(
        this.settings.userTeam,
        this.settings.oppTeam,
        this.scoreU,
        this.scoreA,
        this.settings.difficulty,
        this.settings.competition,
        {
          playerGoals: this.settings.mode === 'player_career' ? this.scoreU : 0,
          gkSaves: this.stats.userSaves,
        }
      );
      this.pushHud(true);
      return;
    }

    // Dedicated First-Person Goalkeeper Career Mode Loop
    if (this.settings.mode === 'gk_career') {
      this.stepGkCareer(dt);
      return;
    }

    if (this.ballOwner) {
      if (this.ballOwner.team === 'user') this.stats.userPossessionTime += dt;
      else this.stats.oppPossessionTime += dt;
    }

    if (this.pickupCooldown > 0) this.pickupCooldown -= dt;
    if (this.passTargetTimer > 0) {
      this.passTargetTimer -= dt;
      if (this.passTargetTimer <= 0) this.passTargetIdx = -1;
    }
    if (this.shotCharging) this.shotCharge = Math.min(1, this.shotCharge + dt * 1.4);

    const diffScale = this.settings.difficulty === 'amateur' ? 0.8 : this.settings.difficulty === 'pro' ? 0.96 : 1.12;
    const oppRating = (TEAMS[this.settings.oppTeam]?.rating || 82) / 90;
    const userRating = (TEAMS[this.settings.userTeam]?.rating || 85) / 90;

    // Controlled user player (supports Chase / Match-Up auto-closing while defending!)
    const active = this.playersU[this.selIndex];
    const move = this.getMoveVector();
    const sprinting = (this.sprintHeld || this.keys.has(' ') || this.keys.has('shift')) && this.stamina > 0.08;
    const chasingNow = (this.chaseHeld || this.keys.has('v')) && this.ballOwner?.team !== 'user';

    if (active.tackleTimer <= 0) {
      const base = 11.4 * userRating * (this.ballOwner === active ? 0.92 : 1.0);
      if (chasingNow) {
        const dx = this.ballPos.x - active.root.position.x;
        const dz = this.ballPos.z - active.root.position.z;
        const d = Math.hypot(dx, dz) || 1;
        const chaseSpd = base * 1.36;
        active.vx = THREE.MathUtils.damp(active.vx, (dx / d) * chaseSpd, 13, dt);
        active.vz = THREE.MathUtils.damp(active.vz, (dz / d) * chaseSpd, 13, dt);
        active.facing = Math.atan2(dz, dx);
        this.stamina = Math.max(0.08, this.stamina - dt * 0.14);
        if (this.ballOwner?.team === 'opp' && d < 2.2 && this.pickupCooldown <= 0) {
          this.ballOwner = active;
          this.lastTouchedTeam = 'user';
          this.lastTouchedPlayer = active;
          this.pickupCooldown = 0.25;
          this.stats.userTackles += 1;
          this.commentary = pickFares('steal');
          efootballAudio.playTackle();
        }
      } else {
        const maxSpd = sprinting && Math.hypot(move.x, move.z) > 0.05 ? base * 1.42 : base;
        active.vx = THREE.MathUtils.damp(active.vx, move.x * maxSpd, 11.5, dt);
        active.vz = THREE.MathUtils.damp(active.vz, move.z * maxSpd, 11.5, dt);
        if (Math.hypot(move.x, move.z) > 0.12) active.facing = Math.atan2(move.z, move.x);
        if (sprinting && Math.hypot(active.vx, active.vz) > 10) this.stamina = Math.max(0, this.stamina - dt * 0.22);
        else this.stamina = Math.min(1, this.stamina + dt * 0.2);
      }
    } else {
      active.vx *= Math.pow(0.18, dt);
      active.vz *= Math.pow(0.18, dt);
    }
    active.root.position.x = THREE.MathUtils.clamp(active.root.position.x + active.vx * dt, -PITCH_HALF_L - 0.5, PITCH_HALF_L + 0.5);
    active.root.position.z = THREE.MathUtils.clamp(active.root.position.z + active.vz * dt, -PITCH_HALF_W - 0.5, PITCH_HALF_W + 0.5);

    // Teammates AI using dynamic formation & tactic style (intended pass receiver jogs toward ball!)
    const coords = this.getFormationCoords();
    const tacticShift =
      this.settings.tactic === 'counter' ? 6.5 : this.settings.tactic === 'pressing' ? 4.0 : 0;
    const shiftX = THREE.MathUtils.clamp(this.ballPos.x * 0.58 + tacticShift, -24, 28);
    this.playersU.forEach((p, i) => {
      if (i === this.selIndex) return;
      if (p.isKeeper) { this.updateKeeperAI(p, -1, dt, 1.05); return; }
      const [hx, hz] = coords[i];
      let tx = hx + shiftX + (this.ballOwner?.team === 'user' && i >= 8 ? 10.5 : 0);
      let tz = hz + this.ballPos.z * (this.settings.tactic === 'possession' ? 0.18 : 0.28);
      if (i === this.passTargetIdx && !this.ballOwner && this.passTargetTimer > 0) {
        tx = this.ballPos.x;
        tz = this.ballPos.z;
      }
      tx = THREE.MathUtils.clamp(tx, -PITCH_HALF_L + 4, PITCH_HALF_L - 3.5);
      tz = THREE.MathUtils.clamp(tz, -PITCH_HALF_W + 2.5, PITCH_HALF_W - 2.5);
      const dx = tx - p.root.position.x;
      const dz = tz - p.root.position.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.4) {
        const sp = Math.min(d * 2.4, i === this.passTargetIdx ? 12.2 : 9.8);
        p.vx = THREE.MathUtils.damp(p.vx, (dx / d) * sp, 7, dt);
        p.vz = THREE.MathUtils.damp(p.vz, (dz / d) * sp, 7, dt);
        p.facing = Math.atan2(p.vz, p.vx);
      } else {
        p.vx = THREE.MathUtils.damp(p.vx, 0, 8, dt);
        p.vz = THREE.MathUtils.damp(p.vz, 0, 8, dt);
        p.facing = Math.atan2(this.ballPos.z - p.root.position.z, this.ballPos.x - p.root.position.x);
      }
      p.root.position.x += p.vx * dt;
      p.root.position.z += p.vz * dt;
    });

    // Opponents AI
    let closestIdx = -1;
    let closestD = Infinity;
    this.playersA.forEach((p, i) => {
      if (p.isKeeper) return;
      const d = Math.hypot(p.root.position.x - this.ballPos.x, p.root.position.z - this.ballPos.z);
      if (d < closestD) { closestD = d; closestIdx = i; }
    });
    if (this.oppPassCooldown > 0) this.oppPassCooldown -= dt;

    this.playersA.forEach((p, i) => {
      if (p.isKeeper) { this.updateKeeperAI(p, 1, dt, diffScale * oppRating); return; }
      if (this.ballOwner === p) {
        const distGoal = p.root.position.x - (-PITCH_HALF_L);
        if (distGoal < 24 && Math.abs(p.root.position.z) < 16 && this.oppPassCooldown <= 0) {
          const aimZ = (Math.random() - 0.5) * (GOAL_HALF_W * 1.65);
          const dx = -PITCH_HALF_L - p.root.position.x;
          const dz = aimZ - p.root.position.z;
          const d = Math.hypot(dx, dz) || 1;
          const sp = 27 + diffScale * 8;
          this.ballOwner = null;
          this.pickupCooldown = 0.24;
          this.lastTouchedTeam = 'opp';
          this.lastTouchedPlayer = p;
          this.ballVel.set((dx / d) * sp, 2.1 + Math.random() * 2.8, (dz / d) * sp);
          p.kickTimer = 0.24;
          p.facing = Math.atan2(dz, dx);
          this.stats.oppShots += 1;
          if (Math.abs(aimZ) < GOAL_HALF_W) this.stats.oppShotsOnTarget += 1;
          this.commentary = pickFares('shot');
          efootballAudio.playKick(0.8);
          this.oppPassCooldown = 0.9;
          return;
        }

        const nearDef = this.playersU.reduce((md, u) => Math.min(md, u.root.position.distanceTo(p.root.position)), 99);
        if (this.oppPassCooldown <= 0 && (nearDef < 4.0 || Math.random() < dt * 0.45)) {
          const cands = this.playersA.filter((m, mi) => m !== p && mi > 0 && m.root.position.x < p.root.position.x + 3);
          if (cands.length > 0) {
            const mate = cands[Math.floor(Math.random() * cands.length)];
            const dx = mate.root.position.x - p.root.position.x;
            const dz = mate.root.position.z - p.root.position.z;
            const d = Math.hypot(dx, dz) || 1;
            const ps = THREE.MathUtils.clamp(16 + d * 0.45, 17, 30);
            this.ballOwner = null;
            this.pickupCooldown = 0.2;
            this.lastTouchedTeam = 'opp';
            this.lastTouchedPlayer = p;
            this.ballVel.set((dx / d) * ps, d > 18 ? 2.8 : 0.45, (dz / d) * ps);
            p.kickTimer = 0.22;
            p.facing = Math.atan2(dz, dx);
            this.stats.oppPasses += 1;
            this.oppPassCooldown = 1.15;
            efootballAudio.playKick(0.45);
            return;
          }
        }
        if (this.settings.mode === 'online' && this.settings.onlineRole === 'host' && Math.hypot(this.remoteGuestInput.x, this.remoteGuestInput.y) > 0.1) {
          const spG = 11.4 * oppRating;
          p.vx = THREE.MathUtils.damp(p.vx, this.remoteGuestInput.x * spG, 10, dt);
          p.vz = THREE.MathUtils.damp(p.vz, this.remoteGuestInput.y * spG, 10, dt);
          p.facing = Math.atan2(p.vz, p.vx);
          p.root.position.x = THREE.MathUtils.clamp(p.root.position.x + p.vx * dt, -PITCH_HALF_L + 1, PITCH_HALF_L - 1);
          p.root.position.z = THREE.MathUtils.clamp(p.root.position.z + p.vz * dt, -PITCH_HALF_W + 1, PITCH_HALF_W - 1);
          return;
        }
        const sp = 8.8 * diffScale * oppRating;
        p.vx = THREE.MathUtils.damp(p.vx, -sp, 6, dt);
        p.vz = THREE.MathUtils.damp(p.vz, THREE.MathUtils.clamp(-p.root.position.z * 0.35, -4, 4), 6, dt);
        p.facing = Math.atan2(p.vz, p.vx);
        p.root.position.x = THREE.MathUtils.clamp(p.root.position.x + p.vx * dt, -PITCH_HALF_L + 1, PITCH_HALF_L - 1);
        p.root.position.z = THREE.MathUtils.clamp(p.root.position.z + p.vz * dt, -PITCH_HALF_W + 1, PITCH_HALF_W - 1);
        return;
      }

      const [hx, hz] = FALLBACK_FORMATION[i];
      let tx = -hx + THREE.MathUtils.clamp(this.ballPos.x * 0.52, -26, 22);
      let tz = -hz + this.ballPos.z * 0.25;
      if (i === closestIdx && (!this.ballOwner || this.ballOwner.team === 'user')) {
        tx = this.ballPos.x; tz = this.ballPos.z;
      }
      tx = THREE.MathUtils.clamp(tx, -PITCH_HALF_L + 3.5, PITCH_HALF_L - 3.5);
      tz = THREE.MathUtils.clamp(tz, -PITCH_HALF_W + 2.5, PITCH_HALF_W - 2.5);
      const dx = tx - p.root.position.x;
      const dz = tz - p.root.position.z;
      const d = Math.hypot(dx, dz);
      const sp = (i === closestIdx ? 9.0 : 8.0) * diffScale * oppRating;
      if (d > 0.4) {
        p.vx = THREE.MathUtils.damp(p.vx, (dx / d) * Math.min(sp, d * 2.4), 6, dt);
        p.vz = THREE.MathUtils.damp(p.vz, (dz / d) * Math.min(sp, d * 2.4), 6, dt);
        p.facing = Math.atan2(p.vz, p.vx);
      } else {
        p.vx = THREE.MathUtils.damp(p.vx, 0, 8, dt);
        p.vz = THREE.MathUtils.damp(p.vz, 0, 8, dt);
      }
      p.root.position.x += p.vx * dt;
      p.root.position.z += p.vz * dt;
    });

    this.resolveSeparation();

    if (this.ballOwner) {
      const o = this.ballOwner;
      this.ballPos.x = THREE.MathUtils.damp(this.ballPos.x, o.root.position.x + Math.cos(o.facing) * 0.96, 22, dt);
      this.ballPos.z = THREE.MathUtils.damp(this.ballPos.z, o.root.position.z + Math.sin(o.facing) * 0.96, 22, dt);
      this.ballPos.y = BALL_RADIUS;
      this.ballVel.set(o.vx, 0, o.vz);
      const sp = Math.hypot(o.vx, o.vz);
      if (sp > 0.2) {
        _rollAxis.set(-o.vz, 0, o.vx).normalize();
        this.ball.rotateOnWorldAxis(_rollAxis, (sp * dt) / BALL_RADIUS);
      }
      if (o.team === 'user' && this.pickupCooldown <= 0) {
        for (let i = 0; i < this.playersA.length; i++) {
          const opp = this.playersA[i];
          if (opp.root.position.distanceTo(this.ballPos) < 1.15 && Math.random() < dt * 2.0 * diffScale) {
            this.ballOwner = opp;
            this.lastTouchedTeam = 'opp';
            this.lastTouchedPlayer = opp;
            this.pickupCooldown = 0.4;
            this.oppPassCooldown = 0.65;
            this.stats.oppTackles += 1;
            efootballAudio.playTackle();
            break;
          }
        }
      }
    } else {
      this.updateLooseBall(dt, false);
    }

    this.ball.position.copy(this.ballPos);
    this.ballShadow.position.set(this.ballPos.x, 0.04, this.ballPos.z);
    const hf = Math.max(0.35, 1 - this.ballPos.y * 0.08);
    this.ballShadow.scale.set(hf, hf, 1);

    this.playersU.forEach((p, i) => animateProPlayer(p, dt, this.elapsed, i === this.selIndex));
    this.playersA.forEach((p) => animateProPlayer(p, dt, this.elapsed, false));
  }

  private stepGkCareer(dt: number) {
    const gk = this.playersU[0];
    const shooter = this.playersA[9];
    const move = this.getMoveVector();
    if (Math.abs(move.z) > 0.2) {
      gk.root.position.z = THREE.MathUtils.clamp(gk.root.position.z + move.z * 11 * dt, -GOAL_HALF_W + 0.9, GOAL_HALF_W - 0.9);
    }

    if (!this.gkCareerFlightActive) {
      this.gkCareerShotTimer -= dt;
      if (this.gkCareerShotTimer <= 0) {
        this.gkCareerFlightActive = true;
        this.ballOwner = null;
        const targetZ = (Math.random() - 0.5) * (GOAL_HALF_W * 1.72);
        const targetY = 0.55 + Math.random() * (GOAL_HEIGHT - 1.15);
        const dx = -PITCH_HALF_L - shooter.root.position.x;
        const dz = targetZ - shooter.root.position.z;
        const d = Math.hypot(dx, dz) || 1;
        const spd = 25 + Math.random() * 7;
        const tFlight = Math.abs(dx) / spd;
        const vy = (targetY - BALL_RADIUS + 0.5 * GRAVITY * tFlight * tFlight) / tFlight;
        this.ballVel.set((dx / d) * spd, vy, (dz / d) * spd);
        shooter.kickTimer = 0.26;
        this.stats.oppShots += 1;
        this.commentary = pickFares('shot');
        efootballAudio.playKick(0.85);
        efootballAudio.setCrowdExcitement(0.8);
      }
    } else {
      this.ballVel.y -= GRAVITY * dt;
      this.ballPos.addScaledVector(this.ballVel, dt);
      this.ball.position.copy(this.ballPos);
      this.ballShadow.position.set(this.ballPos.x, 0.04, this.ballPos.z);

      if (this.ballPos.x <= -PITCH_HALF_L + 1.8) {
        const reach = gk.diveTimer > 0 ? 2.85 : 1.75;
        if (Math.abs(this.ballPos.z - gk.root.position.z) < reach && this.ballPos.y <= GOAL_HEIGHT) {
          this.stats.userSaves += 1;
          this.bannerTitle = 'تصدي عالمي!';
          this.bannerSubtitle = gk.name;
          this.commentary = pickFares('save');
          efootballAudio.playApplause(1.6);
          efootballAudio.speakFaresAwad('تألق خرافي من الحارس! تصدي أسطوري!', 'high');
          this.setupGkCareerRound();
          this.pushHud(true);
        } else if (this.ballPos.x <= -PITCH_HALF_L + 0.1) {
          this.scoreA += 1;
          this.stats.oppGoals += 1;
          this.bannerTitle = 'هدف في المرمى';
          this.bannerSubtitle = shooter.name;
          this.commentary = pickFares('goalOpp');
          efootballAudio.playGoalRoar();
          this.setupGkCareerRound();
          this.pushHud(true);
        }
      }
    }

    this.playersU.forEach((p, i) => animateProPlayer(p, dt, this.elapsed, i === 0));
    this.playersA.forEach((p) => animateProPlayer(p, dt, this.elapsed, false));
  }

  private updateKeeperAI(gk: PlayerRig, side: -1 | 1, dt: number, scale: number) {
    const goalX = side * (PITCH_HALF_L - 1.9);
    const tracking = Math.abs(this.ballPos.x - goalX) < 26 ? 0.84 : 0.65;
    const targetZ = THREE.MathUtils.clamp(this.ballPos.z * tracking, -GOAL_HALF_W + 0.75, GOAL_HALF_W - 0.75);
    const targetX = goalX - side * (Math.abs(this.ballPos.x - goalX) < 18 ? 2.5 : 0);
    const kSpd = 9.8 * Math.max(0.85, scale);
    gk.vx = THREE.MathUtils.clamp((targetX - gk.root.position.x) * 6.0, -kSpd, kSpd);
    gk.vz = THREE.MathUtils.clamp((targetZ - gk.root.position.z) * 7.8, -kSpd, kSpd);
    gk.root.position.x += gk.vx * dt;
    gk.root.position.z += gk.vz * dt;
    gk.facing = Math.atan2(this.ballPos.z - gk.root.position.z, this.ballPos.x - gk.root.position.x);

    if (this.ballOwner === gk) {
      this.ballOwner = null;
      this.pickupCooldown = 0.25;
      this.ballVel.set((side === -1 ? 1 : -1) * 32, 6.2, (Math.random() - 0.5) * 14);
      gk.kickTimer = 0.24;
      efootballAudio.playKick(0.85);
      return;
    }
    if (!this.ballOwner && Math.abs(this.ballVel.x) > 13 && Math.abs(this.ballPos.x - goalX) < 13) {
      const coming = side === -1 ? this.ballVel.x < 0 : this.ballVel.x > 0;
      if (coming && gk.diveTimer <= 0 && Math.abs(this.ballPos.z - gk.root.position.z) < 4.8) {
        gk.diveDir = this.ballPos.z >= gk.root.position.z ? 1 : -1;
        gk.diveTimer = 0.58;
      }
    }
  }

  private resolveSeparation() {
    const all = [...this.playersU, ...this.playersA];
    const minD = 1.35;
    for (let i = 0; i < all.length; i++) {
      const a = all[i];
      for (let j = i + 1; j < all.length; j++) {
        const b = all[j];
        const dx = b.root.position.x - a.root.position.x;
        const dz = b.root.position.z - a.root.position.z;
        const dSq = dx * dx + dz * dz;
        if (dSq > 0.0001 && dSq < minD * minD) {
          const d = Math.sqrt(dSq);
          const push = (minD - d) * 0.45;
          a.root.position.x -= (dx / d) * push; a.root.position.z -= (dz / d) * push;
          b.root.position.x += (dx / d) * push; b.root.position.z += (dz / d) * push;
        }
      }
    }
  }

  private updateLooseBall(dt: number, inGoalNet: boolean) {
    // Magnus lateral curve effect (Blitz Curler spin!)
    if (Math.abs(this.ballSpinY) > 0.25) {
      this.ballVel.z += this.ballSpinY * dt;
      this.ballSpinY *= Math.pow(0.58, dt);
    }

    this.ballVel.y -= GRAVITY * dt;
    this.ballPos.addScaledVector(this.ballVel, dt);
    if (this.ballPos.y <= BALL_RADIUS) {
      this.ballPos.y = BALL_RADIUS;
      this.ballSpinY *= 0.35;
      if (this.blitzActive) {
        this.blitzActive = false;
        this.blitzHalo.visible = false;
        this.blitzTrail.visible = false;
      }
      if (Math.abs(this.ballVel.y) > 1.8) {
        this.ballVel.y = -this.ballVel.y * 0.56;
        this.ballVel.x *= 0.9; this.ballVel.z *= 0.9;
      } else {
        this.ballVel.y = 0;
        const drag = Math.pow(0.32, dt);
        this.ballVel.x *= drag; this.ballVel.z *= drag;
      }
    } else {
      const drag = Math.pow(this.blitzActive ? 0.93 : 0.86, dt);
      this.ballVel.x *= drag; this.ballVel.z *= drag;
    }

    // Update Blitz halo & glowing arc trail
    if (this.blitzActive) {
      this.blitzHalo.visible = true;
      this.blitzHalo.position.copy(this.ballPos);
      const pulse = 1.0 + Math.sin(this.elapsed * 22) * 0.14;
      this.blitzHalo.scale.set(pulse, pulse, pulse);
      this.blitzTrailPts.push(this.ballPos.clone());
      if (this.blitzTrailPts.length > 20) this.blitzTrailPts.shift();
      const attr = this.blitzTrail.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < 20; i++) {
        const pt = this.blitzTrailPts[Math.min(i, this.blitzTrailPts.length - 1)] || this.ballPos;
        attr.setXYZ(i, pt.x, pt.y, pt.z);
      }
      attr.needsUpdate = true;
      this.blitzTrail.visible = true;
    } else {
      this.blitzHalo.visible = false;
      this.blitzTrail.visible = false;
    }

    const hSpd = Math.hypot(this.ballVel.x, this.ballVel.z);
    if (hSpd > 0.25) {
      _rollAxis.set(-this.ballVel.z, 0, this.ballVel.x).normalize();
      this.ball.rotateOnWorldAxis(_rollAxis, (hSpd * dt) / BALL_RADIUS);
    }

    if (inGoalNet) {
      this.blitzActive = false;
      this.ballSpinY = 0;
      this.blitzHalo.visible = false;
      this.blitzTrail.visible = false;
      this.ballPos.x = THREE.MathUtils.clamp(this.ballPos.x, -PITCH_HALF_L - GOAL_DEPTH + 0.3, PITCH_HALF_L + GOAL_DEPTH - 0.3);
      this.ballPos.z = THREE.MathUtils.clamp(this.ballPos.z, -GOAL_HALF_W + 0.3, GOAL_HALF_W - 0.3);
      this.ball.position.copy(this.ballPos);
      this.ballShadow.position.set(this.ballPos.x, 0.04, this.ballPos.z);
      return;
    }

    // Post & crossbar check
    [-PITCH_HALF_L, PITCH_HALF_L].forEach((gx) => {
      if (Math.abs(this.ballPos.x - gx) < BALL_RADIUS + 0.16) {
        [-GOAL_HALF_W, GOAL_HALF_W].forEach((pz) => {
          if (Math.abs(this.ballPos.z - pz) < BALL_RADIUS + 0.18 && this.ballPos.y < GOAL_HEIGHT + 0.15) {
            this.ballVel.x = -this.ballVel.x * 0.72;
            this.ballVel.z += (this.ballPos.z - pz) * 6;
            this.ballSpinY = 0;
            this.blitzActive = false;
            this.commentary = pickFares('post');
            this.camShake = 0.24;
            efootballAudio.playPostClang();
            efootballAudio.playCrowdGasp();
            efootballAudio.speakFaresAwad('في القائم يا إلهي!', 'normal');
          }
        });
        if (Math.abs(this.ballPos.y - GOAL_HEIGHT) < BALL_RADIUS + 0.18 && Math.abs(this.ballPos.z) <= GOAL_HALF_W) {
          this.ballVel.y = -Math.abs(this.ballVel.y) * 0.75;
          this.ballVel.x = -this.ballVel.x * 0.6;
          this.ballSpinY = 0;
          this.blitzActive = false;
          this.commentary = pickFares('post');
          efootballAudio.playPostClang();
          efootballAudio.playCrowdGasp();
        }
      }
    });

    // GOALS
    if (this.ballPos.x > PITCH_HALF_L + 0.2 && Math.abs(this.ballPos.z) < GOAL_HALF_W - 0.15 && this.ballPos.y < GOAL_HEIGHT) {
      this.handleGoal('user'); return;
    }
    if (this.ballPos.x < -PITCH_HALF_L - 0.2 && Math.abs(this.ballPos.z) < GOAL_HALF_W - 0.15 && this.ballPos.y < GOAL_HEIGHT) {
      this.handleGoal('opp'); return;
    }

    // REAL THROW-INS on side touchlines
    if (Math.abs(this.ballPos.z) > PITCH_HALF_W + 0.35) {
      this.awardThrowIn(this.ballPos.z > 0 ? 1 : -1, this.ballPos.x);
      return;
    }

    // REAL CORNER KICKS & GOAL KICKS on endlines
    if (Math.abs(this.ballPos.x) > PITCH_HALF_L + 0.4 && Math.abs(this.ballPos.z) >= GOAL_HALF_W) {
      const endSide = this.ballPos.x > 0 ? 1 : -1;
      const defendingTeam = endSide > 0 ? 'opp' : 'user';
      if (this.lastTouchedTeam === defendingTeam) {
        this.awardCornerKick(endSide, this.ballPos.z > 0 ? 1 : -1);
      } else {
        this.awardGoalKick(endSide);
      }
      return;
    }

    if (this.pickupCooldown <= 0 && this.ballPos.y < 2.35) {
      const checkPick = (list: PlayerRig[], isUser: boolean) => {
        for (let i = 0; i < list.length; i++) {
          const p = list[i];
          const isIntendedReceiver = isUser && i === this.passTargetIdx && this.passTargetTimer > 0;
          const reach = p.isKeeper
            ? (p.diveTimer > 0 ? 2.4 : 1.7)
            : isIntendedReceiver
            ? 2.15
            : 1.38;
          const d = Math.hypot(p.root.position.x - this.ballPos.x, p.root.position.z - this.ballPos.z);
          if (d < reach && this.ballPos.y < (p.isKeeper ? 2.45 : isIntendedReceiver ? 1.85 : 1.5)) {
            if (p.isKeeper && hSpd > 14 && this.lastTouchedTeam !== p.team) {
              if (p.team === 'user') this.stats.userSaves += 1;
              this.commentary = pickFares('save');
              efootballAudio.playApplause(1.2);
              efootballAudio.setCrowdExcitement(0.62);
              efootballAudio.speakFaresAwad('تألق خرافي من الحارس!', 'normal');
            }
            this.ballOwner = p;
            this.ballSpinY = 0;
            this.blitzActive = false;
            this.blitzHalo.visible = false;
            this.blitzTrail.visible = false;
            this.passTargetIdx = -1;
            this.passTargetTimer = 0;
            this.lastTouchedTeam = isUser ? 'user' : 'opp';
            this.lastTouchedPlayer = p;
            if (isUser) this.selIndex = i;
            else this.oppPassCooldown = 0.55;
            this.pickupCooldown = 0.14;
            return true;
          }
        }
        return false;
      };
      if (!checkPick(this.playersU, true)) checkPick(this.playersA, false);
    }
  }

  private updateCamera(dt: number) {
    const camMode =
      this.settings.mode === 'gk_career'
        ? 'gk_fpv'
        : this.settings.mode === 'player_career' && this.settings.cameraPreset === 'broadcast'
        ? 'fpv'
        : this.settings.cameraPreset;

    // Hide own nameplate inside FPV cameras so it never blocks the lens
    this.playersU.forEach((p, i) => {
      const hideSelf =
        (camMode === 'gk_fpv' && i === 0) || (camMode === 'fpv' && i === this.selIndex);
      p.nameSprite.visible = !hideSelf && this.phase !== 'menu' && this.phase !== 'loading';
      if (hideSelf) p.selectArrow.visible = false;
    });

    if (this.phase === 'menu' || this.phase === 'loading') {
      const a = this.elapsed * 0.09;
      _camGoal.set(Math.sin(a) * 44, 27 + Math.sin(a * 1.4) * 3, 58 + Math.cos(a) * 9);
      _camLook.set(0, 1.5, 0);
    } else if (this.phase === 'penalty_shootout' || this.phase === 'penalty') {
      _camGoal.set(PENALTY_SPOT_X - 10.2, 3.8, this.penalty.aimX * 1.2);
      _camLook.set(PITCH_HALF_L, 1.5, 0);
    } else if (camMode === 'gk_fpv') {
      const gk = this.playersU[0];
      _camGoal.set(gk.root.position.x + 0.55, 2.02, gk.root.position.z);
      _camLook.set(this.ballPos.x, Math.max(1.2, this.ballPos.y), this.ballPos.z);
    } else if (camMode === 'fpv') {
      const active = this.playersU[this.selIndex];
      const fx = Math.cos(active.facing);
      const fz = Math.sin(active.facing);
      _camGoal.set(active.root.position.x + fx * 0.35, 2.08, active.root.position.z + fz * 0.35);
      // Track the ball directly when off-ball, or look smoothly between dribble vector & goal when carrying!
      if (this.ballOwner === active) {
        const goalLookX = PITCH_HALF_L;
        const goalLookZ = 0;
        _camLook.set(
          THREE.MathUtils.lerp(active.root.position.x + fx * 15, goalLookX, 0.32),
          0.95,
          THREE.MathUtils.lerp(active.root.position.z + fz * 15, goalLookZ, 0.32)
        );
      } else {
        _camLook.set(this.ballPos.x, Math.max(0.85, this.ballPos.y), this.ballPos.z);
      }
    } else if (this.phase === 'corner') {
      const endSide = this.pendingSetPiecePos.x > 0 ? 1 : -1;
      _camGoal.set(this.pendingSetPiecePos.x + endSide * 3, 12.5, this.pendingSetPiecePos.z + (this.pendingSetPiecePos.z > 0 ? 12 : -12));
      _camLook.set(endSide * (PITCH_HALF_L - 10), 1.0, 0);
    } else if (this.phase === 'goal') {
      const gx = this.lastScorerTeam === 'user' ? PITCH_HALF_L - 5 : -PITCH_HALF_L + 5;
      _camGoal.set(gx * 0.7, 13.5, 28);
      _camLook.set(gx, 1.5, 0);
    } else if (camMode === 'endline') {
      _camGoal.set(this.ballPos.x - 24, 15.8, this.ballPos.z * 0.72);
      _camLook.set(this.ballPos.x + 11, 0.75, this.ballPos.z * 0.72);
    } else if (camMode === 'dynamic') {
      const active = this.playersU[this.selIndex];
      const focusX = active ? this.ballPos.x * 0.76 + active.root.position.x * 0.24 : this.ballPos.x;
      const focusZ = active ? this.ballPos.z * 0.76 + active.root.position.z * 0.24 : this.ballPos.z;
      const nearBox = Math.abs(this.ballPos.x) > 30 ? 0.8 : 1.0;
      _camGoal.set(focusX * 0.78, 24.5 * nearBox, focusZ * 0.56 + 38 * nearBox);
      _camLook.set(this.ballPos.x * 0.92, Math.max(0.55, this.ballPos.y * 0.5), this.ballPos.z * 0.72);
    } else {
      _camGoal.set(this.ballPos.x * 0.72, 31.5, this.ballPos.z * 0.52 + 43);
      _camLook.set(this.ballPos.x * 0.9, Math.max(0.55, this.ballPos.y * 0.45), this.ballPos.z * 0.68);
    }

    const targetFov = this.blitzActive ? 50 : this.sprintHeld && this.ballOwner?.team === 'user' ? 48.5 : 46;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 4.5, dt);
      this.camera.updateProjectionMatrix();
    }

    const dampK = camMode === 'fpv' || camMode === 'gk_fpv' ? 12.5 : 5.8;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camGoal.x, dampK, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camGoal.y, 5.4, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camGoal.z, 5.4, dt);

    if (this.camShake > 0.01) {
      this.camera.position.x += (Math.random() - 0.5) * this.camShake;
      this.camera.position.y += (Math.random() - 0.5) * this.camShake;
    }

    const lookK = camMode === 'fpv' || camMode === 'gk_fpv' ? 10.5 : 7.6;
    _currLook.x = THREE.MathUtils.damp(_currLook.x, _camLook.x, lookK, dt);
    _currLook.y = THREE.MathUtils.damp(_currLook.y, _camLook.y, lookK, dt);
    _currLook.z = THREE.MathUtils.damp(_currLook.z, _camLook.z, lookK, dt);
    this.camera.lookAt(_currLook);
  }

  private pushHud(force = false) {
    const now = performance.now();
    if (!force && now - this.lastHudPush < 90) return;
    this.lastHudPush = now;
    const active = this.playersU[this.selIndex];
    const radar: RadarDot[] = [];
    this.playersU.forEach((p, i) => radar.push({ x: p.root.position.x / PITCH_HALF_L, z: p.root.position.z / PITCH_HALF_W, team: 'user', selected: i === this.selIndex }));
    this.playersA.forEach((p) => radar.push({ x: p.root.position.x / PITCH_HALF_L, z: p.root.position.z / PITCH_HALF_W, team: 'opp' }));
    radar.push({ x: this.referee.root.position.x / PITCH_HALF_L, z: this.referee.root.position.z / PITCH_HALF_W, team: 'ref' });
    radar.push({ x: this.ballPos.x / PITCH_HALF_L, z: this.ballPos.z / PITCH_HALF_W, team: 'ball' });

    const halfDur = this.settings.duration / 2;
    const inStoppage =
      (this.half === 1 && this.clockSeconds > halfDur) ||
      (this.half === 2 && this.clockSeconds > this.settings.duration);

    this.onHudUpdate({
      phase: this.phase,
      mode: this.settings.mode,
      competition: this.settings.competition,
      userTeam: this.settings.userTeam,
      oppTeam: this.settings.oppTeam,
      scoreU: this.scoreU,
      scoreA: this.scoreA,
      clockSeconds: this.clockSeconds,
      duration: this.settings.duration,
      half: this.half,
      stoppageMinutes: this.stoppageMinutes,
      inStoppage,
      commentary: this.commentary,
      bannerTitle: this.bannerTitle,
      bannerSubtitle: this.bannerSubtitle,
      cardType: this.cardType,
      setPieceUserAction: this.setPieceUserAction,
      activePlayerName: active ? active.name : '',
      activePlayerNumber: active ? active.number : 10,
      hasPossession: this.ballOwner?.team === 'user',
      stamina: this.stamina,
      shotCharge: this.shotCharge,
      blitzActive: this.blitzActive,
      chasing: (this.chaseHeld || this.keys.has('v')) && this.ballOwner?.team !== 'user',
      fps: Math.round(this.currentFps),
      activeQuality: this.activeQuality,
      stats: { ...this.stats },
      radar,
      lastScorer: this.lastScorer,
      lastScorerTeam: this.lastScorerTeam,
      penalty: {
        ...this.penalty,
        userHistory: [...this.penalty.userHistory],
        oppHistory: [...this.penalty.oppHistory],
      },
    });
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') { this.frameId = window.setTimeout(cb, 80); return; }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) { if (sync) gl.deleteSync(sync); return; }
      const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (st === gl.UNSIGNALED) this.frameId = window.setTimeout(poll, 5);
      else { if (sync) gl.deleteSync(sync); this.frameId = window.setTimeout(cb, 80); }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;
    this.elapsed += dt;

    this.fpsAccum += dt;
    this.fpsSamples += 1;
    if (this.fpsAccum >= 0.5) {
      this.currentFps = this.fpsSamples / this.fpsAccum;
      this.fpsAccum = 0; this.fpsSamples = 0;
    }

    this.stepSimulation(dt);
    this.stadium?.update(this.elapsed, dt, this.cheerAmount);
    this.updateCamera(dt);
    this.renderer.render(this.scene, this.camera);
    this.pushHud(false);

    if (this.isSoftwareGl) this.afterDraw(this.tick);
    else this.frameId = requestAnimationFrame(this.tick);
  };

  private handleResize() {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private handleKeyDown(e: KeyboardEvent) {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    this.keys.add(k);

    if (this.phase === 'penalty_shootout' || this.phase === 'penalty') {
      if (this.penalty.turn === 'user_shoot') {
        if (k === 'a' || k === 'arrowleft') this.setPenaltyAim(this.penalty.aimX - 0.25);
        if (k === 'd' || k === 'arrowright') this.setPenaltyAim(this.penalty.aimX + 0.25);
        if ((k === ' ' || k === 'k' || k === 'enter') && !e.repeat) this.startPenaltyCharge();
      } else if (this.penalty.turn === 'user_save') {
        if (k === 'a' || k === 'arrowleft') this.setPenaltyKeeperDive(-1);
        if (k === 's' || k === 'arrowdown' || k === ' ') this.setPenaltyKeeperDive(0);
        if (k === 'd' || k === 'arrowright') this.setPenaltyKeeperDive(1);
      }
      return;
    }

    if (this.settings.mode === 'gk_career' && this.phase === 'playing') {
      if (k === 'a' || k === 'arrowleft') this.setGkCareerDive(-1);
      if (k === 's' || k === 'arrowdown' || k === ' ') this.setGkCareerDive(0);
      if (k === 'd' || k === 'arrowright') this.setGkCareerDive(1);
      return;
    }

    if (this.phase === 'playing' || ((this.phase === 'throwin' || this.phase === 'corner') && this.setPieceUserAction)) {
      if (k === 'j' || k === 'z' || k === 'enter') this.triggerPass(false);
      if (k === 'u' || k === 'y') this.triggerPass(true);
      if ((k === 'k' || k === 'x') && !e.repeat) this.beginShotCharge();
      if (k === 'f' || k === 'r') this.triggerBlitzShot();
      if (k === 'l' || k === 'c') this.triggerTackle();
      if (k === 'e') this.triggerSteal();
      if (k === 'v') this.setChaseHeld(true);
      if (k === 'q' || k === 'tab') { e.preventDefault(); this.triggerSwitch(); }
      if (k === 'escape' || k === 'p') this.togglePause();
    } else if (this.phase === 'paused' && (k === 'escape' || k === 'p')) {
      this.togglePause();
    }
  }

  private handleKeyUp(e: KeyboardEvent) {
    const k = e.key.toLowerCase();
    this.keys.delete(k);
    if ((this.phase === 'penalty_shootout' || this.phase === 'penalty') && this.penalty.charging) {
      if (k === ' ' || k === 'k' || k === 'enter') this.releasePenaltyShot();
      return;
    }
    if ((k === 'k' || k === 'x') && this.shotCharging) this.releaseShot();
    if (k === 'v') this.setChaseHeld(false);
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.onResizeBound);
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLostBound);
    efootballAudio.dispose();

    this.stadium?.dispose();
    this.playersU.forEach((p) => p.dispose());
    this.playersA.forEach((p) => p.dispose());
    this.referee.dispose();
    this.linesmanTop.dispose();
    this.linesmanBot.dispose();
    this.penTargetRing.geometry.dispose();
    (this.penTargetRing.material as THREE.Material).dispose();
    this.shadowTex.dispose();
    this.ballTex.dispose();
    this.ball.geometry.dispose();
    (this.ball.material as THREE.Material).dispose();
    this.ballShadow.geometry.dispose();
    (this.ballShadow.material as THREE.Material).dispose();
    this.blitzHalo.geometry.dispose();
    (this.blitzHalo.material as THREE.Material).dispose();
    this.blitzTrail.geometry.dispose();
    (this.blitzTrail.material as THREE.Material).dispose();
    this.confettiMesh.geometry.dispose();
    (this.confettiMesh.material as THREE.Material).dispose();
    this.renderer.dispose();
  }
}
