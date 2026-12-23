import * as THREE from 'three';
import { KitPattern } from './types';
import { createPlayerNameTexture, createProJerseyTexture } from './textures';

export interface PlayerRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  selectRing: THREE.Mesh;
  selectArrow: THREE.Mesh;
  nameSprite: THREE.Sprite;
  nameTexNormal: THREE.CanvasTexture;
  nameTexActive: THREE.CanvasTexture;
  nameActiveState: boolean;
  name: string;
  number: number;
  isKeeper: boolean;
  team: 'user' | 'opp';
  vx: number;
  vz: number;
  facing: number;
  stridePhase: number;
  kickTimer: number;
  tackleTimer: number;
  diveTimer: number;
  diveDir: number;
  throwTimer: number;
  dispose: () => void;
}

export interface OfficialRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  cardMesh?: THREE.Mesh;
  flagMesh?: THREE.Mesh;
  vx: number;
  vz: number;
  facing: number;
  stridePhase: number;
  signalTimer: number;
  cardType: 'none' | 'yellow' | 'red';
  dispose: () => void;
}

const SKIN_TONES = [0xf2c9a5, 0xe0ac82, 0xc68652, 0x8d5524, 0x5c381f, 0xecbf97];
const HAIR_COLORS = [0x1c1917, 0x292524, 0x451a03, 0x713f12, 0xd4a017, 0x0f0e0d];

function createFaceTexture(skinHex: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = `#${skinHex.toString(16).padStart(6, '0')}`;
  ctx.fillRect(0, 0, 128, 128);

  // Subtle realistic shading on front face (+X hemisphere on SphereGeometry)
  // Eyes & eyebrows centered around u=0.25 (or mapped cleanly via rotation)
  const cx = 64;
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(cx - 22, 50, 16, 4);
  ctx.fillRect(cx + 6, 50, 16, 4);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(cx - 19, 57, 10, 6);
  ctx.fillRect(cx + 9, 57, 10, 6);
  ctx.fillStyle = '#111827';
  ctx.fillRect(cx - 16, 58, 5, 5);
  ctx.fillRect(cx + 12, 58, 5, 5);
  // Nose shadow
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.fillRect(cx - 3, 64, 6, 13);
  // Mouth
  ctx.fillStyle = 'rgba(130,52,48,0.68)';
  ctx.fillRect(cx - 10, 84, 20, 4);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let sharedGeos: {
  torso: THREE.CapsuleGeometry;
  chestPlate: THREE.CylinderGeometry;
  shorts: THREE.CylinderGeometry;
  head: THREE.SphereGeometry;
  hair: THREE.SphereGeometry;
  neck: THREE.CylinderGeometry;
  shoulder: THREE.SphereGeometry;
  thigh: THREE.CapsuleGeometry;
  sock: THREE.CapsuleGeometry;
  bootUpper: THREE.CapsuleGeometry;
  bootSole: THREE.BoxGeometry;
  sleeve: THREE.CapsuleGeometry;
  forearm: THREE.CapsuleGeometry;
  hand: THREE.SphereGeometry;
  shadow: THREE.PlaneGeometry;
  ring: THREE.RingGeometry;
  arrow: THREE.ConeGeometry;
} | null = null;

function getSharedGeos() {
  if (sharedGeos) return sharedGeos;
  sharedGeos = {
    torso: new THREE.CapsuleGeometry(0.24, 0.34, 6, 12),
    chestPlate: new THREE.CylinderGeometry(0.29, 0.22, 0.52, 12),
    shorts: new THREE.CylinderGeometry(0.24, 0.27, 0.28, 12),
    head: new THREE.SphereGeometry(0.215, 16, 14),
    hair: new THREE.SphereGeometry(0.228, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    neck: new THREE.CylinderGeometry(0.08, 0.095, 0.16, 10),
    shoulder: new THREE.SphereGeometry(0.115, 10, 8),
    thigh: new THREE.CapsuleGeometry(0.105, 0.22, 4, 10),
    sock: new THREE.CapsuleGeometry(0.084, 0.29, 4, 10),
    bootUpper: new THREE.CapsuleGeometry(0.068, 0.16, 4, 8),
    bootSole: new THREE.BoxGeometry(0.28, 0.032, 0.13),
    sleeve: new THREE.CapsuleGeometry(0.082, 0.14, 4, 8),
    forearm: new THREE.CapsuleGeometry(0.064, 0.22, 4, 8),
    hand: new THREE.SphereGeometry(0.068, 8, 8),
    shadow: new THREE.PlaneGeometry(1.65, 1.65),
    ring: new THREE.RingGeometry(0.84, 1.04, 32),
    arrow: new THREE.ConeGeometry(0.26, 0.46, 3),
  };
  return sharedGeos;
}

export interface PlayerKitSpec {
  primaryColor: number;
  secondaryColor: number;
  shortsColor: number;
  socksColor: number;
  pattern: KitPattern;
}

export function createProPlayerRig(opts: {
  name: string;
  number: number;
  team: 'user' | 'opp';
  isKeeper: boolean;
  kit: PlayerKitSpec;
  homeX: number;
  homeZ: number;
  shadowTex: THREE.CanvasTexture;
  anisotropy: number;
  castShadow: boolean;
}): PlayerRig {
  const g = getSharedGeos();
  const disposables: { dispose: () => void }[] = [];

  const root = new THREE.Group();
  root.position.set(opts.homeX, 0, opts.homeZ);
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const jerseyTex = createProJerseyTexture(
    opts.kit.primaryColor,
    opts.kit.secondaryColor,
    opts.kit.pattern,
    opts.number,
    opts.anisotropy
  );
  let hash = opts.number * 31;
  for (let i = 0; i < opts.name.length; i++) hash += opts.name.charCodeAt(i) * (i + 7);
  const skinHex = SKIN_TONES[Math.abs(hash) % SKIN_TONES.length];
  const faceTex = createFaceTexture(skinHex);
  disposables.push(jerseyTex, faceTex);

  const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.62 });
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.6 });
  const hairMat = new THREE.MeshStandardMaterial({
    color: HAIR_COLORS[Math.abs(hash >> 2) % HAIR_COLORS.length],
    roughness: 0.8,
  });
  const jerseyMat = new THREE.MeshStandardMaterial({ map: jerseyTex, roughness: 0.68, metalness: 0.06 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: opts.kit.primaryColor, roughness: 0.68 });
  const shortsMat = new THREE.MeshStandardMaterial({ color: opts.kit.shortsColor, roughness: 0.78 });
  const sockMat = new THREE.MeshStandardMaterial({ color: opts.kit.socksColor, roughness: 0.76 });
  const bootMat = new THREE.MeshStandardMaterial({
    color: opts.isKeeper ? 0xffd900 : hash % 3 === 0 ? 0xf8fafc : hash % 3 === 1 ? 0x06b6d4 : 0xef4444,
    roughness: 0.24,
    metalness: 0.36,
  });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
  const gloveMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.42 });
  disposables.push(skinMat, faceMat, hairMat, jerseyMat, sleeveMat, shortsMat, sockMat, bootMat, soleMat, gloveMat);

  // Sculpted athletic V-tapered torso
  const chest = new THREE.Mesh(g.chestPlate, jerseyMat);
  chest.scale.set(0.84, 1.15, 1.2);
  chest.position.y = 1.38;
  chest.castShadow = opts.castShadow;
  bodyPivot.add(chest);

  const torsoCore = new THREE.Mesh(g.torso, jerseyMat);
  torsoCore.scale.set(0.82, 1.0, 1.15);
  torsoCore.position.y = 1.3;
  bodyPivot.add(torsoCore);

  // Rounded athletic shorts
  const shorts = new THREE.Mesh(g.shorts, shortsMat);
  shorts.scale.set(0.88, 1.05, 1.15);
  shorts.position.y = 0.92;
  shorts.castShadow = opts.castShadow;
  bodyPivot.add(shorts);

  const neck = new THREE.Mesh(g.neck, skinMat);
  neck.position.y = 1.76;
  bodyPivot.add(neck);

  // Face rotated toward +X forward
  const head = new THREE.Mesh(g.head, faceMat);
  head.position.y = 1.98;
  head.rotation.y = -Math.PI / 2;
  head.castShadow = opts.castShadow;
  bodyPivot.add(head);

  const hair = new THREE.Mesh(g.hair, hairMat);
  hair.position.set(-0.02, 2.01, 0);
  hair.rotation.z = 0.24;
  bodyPivot.add(hair);

  // Athletic rounded legs & detailed football boots
  const makeLeg = (zOff: number) => {
    const leg = new THREE.Group();
    leg.position.set(0, 0.86, zOff);
    const th = new THREE.Mesh(g.thigh, skinMat);
    th.position.y = -0.19;
    th.castShadow = opts.castShadow;
    const sk = new THREE.Mesh(g.sock, sockMat);
    sk.position.y = -0.56;
    sk.castShadow = opts.castShadow;
    const bt = new THREE.Mesh(g.bootUpper, bootMat);
    bt.rotation.z = Math.PI / 2;
    bt.position.set(0.06, -0.78, 0);
    const sole = new THREE.Mesh(g.bootSole, soleMat);
    sole.position.set(0.06, -0.84, 0);
    leg.add(th, sk, bt, sole);
    return leg;
  };
  const leftLeg = makeLeg(-0.155);
  const rightLeg = makeLeg(0.155);
  bodyPivot.add(leftLeg, rightLeg);

  // Sculpted rounded shoulders + arms + hands/gloves
  const makeArm = (zOff: number) => {
    const arm = new THREE.Group();
    arm.position.set(0, 1.64, zOff);
    const sh = new THREE.Mesh(g.shoulder, sleeveMat);
    const sl = new THREE.Mesh(g.sleeve, sleeveMat);
    sl.position.y = -0.12;
    const fa = new THREE.Mesh(g.forearm, skinMat);
    fa.position.y = -0.37;
    const hd = new THREE.Mesh(g.hand, opts.isKeeper ? gloveMat : skinMat);
    hd.position.y = -0.56;
    if (opts.isKeeper) hd.scale.setScalar(1.36);
    arm.add(sh, sl, fa, hd);
    return arm;
  };
  const leftArm = makeArm(-0.37);
  const rightArm = makeArm(0.37);
  bodyPivot.add(leftArm, rightArm);

  // Soft contact shadow
  const shMat = new THREE.MeshBasicMaterial({
    map: opts.shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.78,
  });
  const shadow = new THREE.Mesh(g.shadow, shMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);
  disposables.push(shMat);

  // Iconic eFootball cyan active ring & floating gold chevron
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x00f0ff,
    transparent: true,
    opacity: 0.94,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const selectRing = new THREE.Mesh(g.ring, ringMat);
  selectRing.rotation.x = -Math.PI / 2;
  selectRing.position.y = 0.05;
  selectRing.visible = false;
  root.add(selectRing);

  const arrowMat = new THREE.MeshBasicMaterial({ color: 0xffd900 });
  const selectArrow = new THREE.Mesh(g.arrow, arrowMat);
  selectArrow.position.set(0, 3.04, 0);
  selectArrow.rotation.x = Math.PI;
  selectArrow.visible = false;
  root.add(selectArrow);

  const nameTexNormal = createPlayerNameTexture(opts.name, opts.number, opts.team, false);
  const nameTexActive = createPlayerNameTexture(opts.name, opts.number, opts.team, true);
  const nameMat = new THREE.SpriteMaterial({
    map: nameTexNormal,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const nameSprite = new THREE.Sprite(nameMat);
  nameSprite.position.set(0, 2.55, 0);
  nameSprite.scale.set(2.9, 0.72, 1);
  nameSprite.renderOrder = 20;
  root.add(nameSprite);

  disposables.push(ringMat, arrowMat, nameTexNormal, nameTexActive, nameMat);

  return {
    root,
    bodyPivot,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    selectRing,
    selectArrow,
    nameSprite,
    nameTexNormal,
    nameTexActive,
    nameActiveState: false,
    name: opts.name,
    number: opts.number,
    isKeeper: opts.isKeeper,
    team: opts.team,
    vx: 0,
    vz: 0,
    facing: opts.team === 'user' ? 0 : Math.PI,
    stridePhase: Math.random() * Math.PI * 2,
    kickTimer: 0,
    tackleTimer: 0,
    diveTimer: 0,
    diveDir: 1,
    throwTimer: 0,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

// Create On-Pitch Match Referee or Checkered-Flag Linesman
export function createOfficialRig(
  role: 'referee' | 'linesman',
  shadowTex: THREE.CanvasTexture,
  castShadow: boolean
): OfficialRig {
  const g = getSharedGeos();
  const disposables: { dispose: () => void }[] = [];

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const skinHex = role === 'referee' ? 0xe0ac82 : 0xd8a178;
  const shirtColor = role === 'referee' ? 0xd9f916 : 0xff7b00; // Hi-vis neon yellow / orange official kit
  const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.62 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x262626, roughness: 0.85 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.65 });
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.72 });
  disposables.push(skinMat, hairMat, shirtMat, blackMat);

  const chest = new THREE.Mesh(g.chestPlate, shirtMat);
  chest.scale.set(0.82, 1.12, 1.16);
  chest.position.y = 1.38;
  chest.castShadow = castShadow;
  bodyPivot.add(chest);

  const shorts = new THREE.Mesh(g.shorts, blackMat);
  shorts.scale.set(0.86, 1.05, 1.12);
  shorts.position.y = 0.92;
  bodyPivot.add(shorts);

  const neck = new THREE.Mesh(g.neck, skinMat);
  neck.position.y = 1.76;
  bodyPivot.add(neck);

  const head = new THREE.Mesh(g.head, skinMat);
  head.position.y = 1.98;
  bodyPivot.add(head);

  const hair = new THREE.Mesh(g.hair, hairMat);
  hair.position.set(-0.02, 2.01, 0);
  bodyPivot.add(hair);

  const makeLeg = (zOff: number) => {
    const leg = new THREE.Group();
    leg.position.set(0, 0.86, zOff);
    const th = new THREE.Mesh(g.thigh, skinMat);
    th.position.y = -0.19;
    const sk = new THREE.Mesh(g.sock, blackMat);
    sk.position.y = -0.56;
    const bt = new THREE.Mesh(g.bootUpper, blackMat);
    bt.rotation.z = Math.PI / 2;
    bt.position.set(0.06, -0.78, 0);
    leg.add(th, sk, bt);
    return leg;
  };
  const leftLeg = makeLeg(-0.15);
  const rightLeg = makeLeg(0.15);
  bodyPivot.add(leftLeg, rightLeg);

  const makeArm = (zOff: number) => {
    const arm = new THREE.Group();
    arm.position.set(0, 1.64, zOff);
    const sl = new THREE.Mesh(g.sleeve, shirtMat);
    sl.position.y = -0.12;
    const fa = new THREE.Mesh(g.forearm, skinMat);
    fa.position.y = -0.37;
    const hd = new THREE.Mesh(g.hand, skinMat);
    hd.position.y = -0.56;
    arm.add(sl, fa, hd);
    return arm;
  };
  const leftArm = makeArm(-0.36);
  const rightArm = makeArm(0.36);
  bodyPivot.add(leftArm, rightArm);

  let cardMesh: THREE.Mesh | undefined;
  let flagMesh: THREE.Mesh | undefined;

  if (role === 'referee') {
    const cardGeo = new THREE.BoxGeometry(0.04, 0.24, 0.16);
    const cardMat = new THREE.MeshBasicMaterial({ color: 0xffd900 });
    cardMesh = new THREE.Mesh(cardGeo, cardMat);
    cardMesh.position.set(0.08, -0.66, 0);
    cardMesh.visible = false;
    rightArm.add(cardMesh);
    disposables.push(cardGeo, cardMat);
  } else {
    const stickGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.6, 6);
    const flagGeo = new THREE.PlaneGeometry(0.38, 0.28);
    const stickMat = new THREE.MeshStandardMaterial({ color: 0x1e293b });
    const flagMat = new THREE.MeshBasicMaterial({ color: 0xff2222, side: THREE.DoubleSide });
    const stick = new THREE.Mesh(stickGeo, stickMat);
    stick.position.set(0.18, -0.62, 0);
    stick.rotation.z = -0.65;
    flagMesh = new THREE.Mesh(flagGeo, flagMat);
    flagMesh.position.set(0.16, 0.18, 0);
    stick.add(flagMesh);
    rightArm.add(stick);
    disposables.push(stickGeo, flagGeo, stickMat, flagMat);
  }

  const shMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.68,
  });
  const shadow = new THREE.Mesh(g.shadow, shMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);
  disposables.push(shMat);

  return {
    root,
    bodyPivot,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    cardMesh,
    flagMesh,
    vx: 0,
    vz: 0,
    facing: 0,
    stridePhase: 0,
    signalTimer: 0,
    cardType: 'none',
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

export function animateProPlayer(p: PlayerRig, dt: number, elapsed: number, isSelected: boolean) {
  const speed = Math.hypot(p.vx, p.vz);
  p.selectRing.visible = isSelected;
  p.selectArrow.visible = isSelected;
  if (p.nameActiveState !== isSelected) {
    p.nameActiveState = isSelected;
    const sm = p.nameSprite.material as THREE.SpriteMaterial;
    sm.map = isSelected ? p.nameTexActive : p.nameTexNormal;
    sm.needsUpdate = true;
    p.nameSprite.scale.set(isSelected ? 3.35 : 2.75, isSelected ? 0.84 : 0.68, 1);
  }
  if (isSelected) {
    p.selectArrow.position.y = 3.06 + Math.sin(elapsed * 5.2) * 0.09;
    p.selectArrow.rotation.y = elapsed * 2.5;
  }

  p.bodyPivot.rotation.y = p.facing;

  if (p.throwTimer > 0) {
    p.throwTimer = Math.max(0, p.throwTimer - dt);
    p.leftArm.rotation.z = 2.5;
    p.rightArm.rotation.z = 2.5;
    return;
  }

  if (p.tackleTimer > 0) {
    p.tackleTimer = Math.max(0, p.tackleTimer - dt);
    p.bodyPivot.position.y = -0.32;
    p.bodyPivot.rotation.z = 1.05;
    p.rightLeg.rotation.z = 0.58;
    p.leftLeg.rotation.z = -0.35;
    return;
  }

  if (p.diveTimer > 0) {
    p.diveTimer = Math.max(0, p.diveTimer - dt);
    const arc = Math.sin((p.diveTimer / 0.58) * Math.PI);
    p.bodyPivot.position.y = arc * 0.72;
    p.bodyPivot.rotation.x = p.diveDir * 1.25 * arc;
    p.leftArm.rotation.z = 1.35 * arc;
    p.rightArm.rotation.z = 1.35 * arc;
    return;
  }

  p.bodyPivot.rotation.x = THREE.MathUtils.damp(p.bodyPivot.rotation.x, 0, 12, dt);
  p.bodyPivot.rotation.z = THREE.MathUtils.damp(p.bodyPivot.rotation.z, -Math.min(speed / 15, 0.24), 10, dt);

  if (speed > 0.35) {
    p.stridePhase += dt * (4.8 + speed * 0.94);
    const amp = Math.min(0.88, 0.24 + speed * 0.062);
    const s = Math.sin(p.stridePhase);
    p.leftLeg.rotation.z = s * amp;
    p.rightLeg.rotation.z = -s * amp;
    p.leftArm.rotation.z = -s * amp * 0.72;
    p.rightArm.rotation.z = s * amp * 0.72;
    p.bodyPivot.position.y = Math.abs(Math.cos(p.stridePhase)) * Math.min(0.11, speed * 0.008);
  } else {
    p.leftLeg.rotation.z = THREE.MathUtils.damp(p.leftLeg.rotation.z, 0, 12, dt);
    p.rightLeg.rotation.z = THREE.MathUtils.damp(p.rightLeg.rotation.z, 0, 12, dt);
    p.leftArm.rotation.z = THREE.MathUtils.damp(p.leftArm.rotation.z, 0, 12, dt);
    p.rightArm.rotation.z = THREE.MathUtils.damp(p.rightArm.rotation.z, 0, 12, dt);
    p.bodyPivot.position.y = THREE.MathUtils.damp(p.bodyPivot.position.y, Math.sin(elapsed * 2.4 + p.number) * 0.018, 10, dt);
  }

  if (p.kickTimer > 0) {
    p.kickTimer = Math.max(0, p.kickTimer - dt);
    const swing = Math.sin((p.kickTimer / 0.24) * Math.PI);
    p.rightLeg.rotation.z = 0.98 * swing;
    p.leftArm.rotation.z = 0.58 * swing;
  }
}

export function animateOfficial(o: OfficialRig, dt: number, elapsed: number) {
  const speed = Math.hypot(o.vx, o.vz);
  o.bodyPivot.rotation.y = o.facing;
  if (o.signalTimer > 0) {
    o.signalTimer = Math.max(0, o.signalTimer - dt);
    o.rightArm.rotation.z = 2.65;
    if (o.cardMesh) {
      o.cardMesh.visible = o.cardType !== 'none';
      (o.cardMesh.material as THREE.MeshBasicMaterial).color.setHex(
        o.cardType === 'red' ? 0xef4444 : 0xffd900
      );
    }
  } else {
    if (o.cardMesh) o.cardMesh.visible = false;
    o.cardType = 'none';
    o.rightArm.rotation.z = THREE.MathUtils.damp(o.rightArm.rotation.z, speed > 0.35 ? -Math.sin(o.stridePhase) * 0.55 : 0, 10, dt);
  }

  if (speed > 0.35) {
    o.stridePhase += dt * (4.8 + speed * 0.9);
    const amp = Math.min(0.82, 0.2 + speed * 0.055);
    const s = Math.sin(o.stridePhase);
    o.leftLeg.rotation.z = s * amp;
    o.rightLeg.rotation.z = -s * amp;
    o.leftArm.rotation.z = -s * amp * 0.65;
    o.bodyPivot.position.y = Math.abs(Math.cos(o.stridePhase)) * 0.06;
  } else {
    o.leftLeg.rotation.z = THREE.MathUtils.damp(o.leftLeg.rotation.z, 0, 10, dt);
    o.rightLeg.rotation.z = THREE.MathUtils.damp(o.rightLeg.rotation.z, 0, 10, dt);
    o.leftArm.rotation.z = THREE.MathUtils.damp(o.leftArm.rotation.z, 0, 10, dt);
    o.bodyPivot.position.y = Math.sin(elapsed * 2.2) * 0.015;
  }
}
