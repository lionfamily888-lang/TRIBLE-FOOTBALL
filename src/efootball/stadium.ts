import * as THREE from 'three';
import { TimeOfDay } from './types';
import {
  createFloodlightGlowTexture,
  createHighResPitchTexture,
  createLedBoardTexture,
  createNetTexture,
} from './textures';

// True Trible Football Mega-Arena full-size stadium dimensions (112m x 74m pitch!)
export const PITCH_HALF_L = 56;
export const PITCH_HALF_W = 37;
export const GOAL_HALF_W = 5.2;
export const GOAL_HEIGHT = 3.05;
export const GOAL_DEPTH = 3.0;
export const BOX_DEPTH = 17.5;
export const BOX_HALF_W = 21.0;
export const PENALTY_SPOT_X = PITCH_HALF_L - 12.0;

export interface StadiumRig {
  group: THREE.Group;
  ledTex: THREE.CanvasTexture;
  crowdBodyMesh: THREE.InstancedMesh;
  crowdHeadMesh: THREE.InstancedMesh;
  crowdBaseY: Float32Array;
  crowdCount: number;
  scarfMesh: THREE.InstancedMesh;
  scarfBaseY: Float32Array;
  scarfCount: number;
  cornerFlags: THREE.Mesh[];
  floodSprites: THREE.Sprite[];
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  rimLight: THREE.DirectionalLight;
  applyTimeOfDay: (mode: TimeOfDay, scene: THREE.Scene) => void;
  update: (elapsed: number, dt: number, cheerAmount: number) => void;
  dispose: () => void;
}

export function buildProStadium(
  anisotropy: number,
  homeShort: string,
  awayShort: string,
  homeColor: number,
  awayColor: number,
  castShadow: boolean
): StadiumRig {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];

  // Extended urban stadium bowl ground so horizon never looks empty
  const outerGeo = new THREE.PlaneGeometry(520, 520);
  const outerMat = new THREE.MeshStandardMaterial({ color: 0x0b1322, roughness: 0.96, metalness: 0.04 });
  const outer = new THREE.Mesh(outerGeo, outerMat);
  outer.rotation.x = -Math.PI / 2;
  outer.position.y = -0.08;
  group.add(outer);
  disposables.push(outerGeo, outerMat);

  // Pro dark-sapphire synthetic pitch surround apron
  const apronGeo = new THREE.PlaneGeometry(PITCH_HALF_L * 2 + 28, PITCH_HALF_W * 2 + 24);
  const apronMat = new THREE.MeshStandardMaterial({ color: 0x0f2140, roughness: 0.84, metalness: 0.08 });
  const apron = new THREE.Mesh(apronGeo, apronMat);
  apron.rotation.x = -Math.PI / 2;
  apron.position.y = -0.025;
  apron.receiveShadow = true;
  group.add(apron);
  disposables.push(apronGeo, apronMat);

  // High-res European Mowed Turf scaled to 112m x 74m
  const pitchTex = createHighResPitchTexture(anisotropy);
  const fullPitchW = PITCH_HALF_L * 2 * (2048 / (2048 - 224));
  const fullPitchH = PITCH_HALF_W * 2 * (1320 / (1320 - 168));
  const pitchGeo = new THREE.PlaneGeometry(fullPitchW, fullPitchH);
  const pitchMat = new THREE.MeshStandardMaterial({
    map: pitchTex,
    roughness: 0.85,
    metalness: 0.03,
  });
  const pitch = new THREE.Mesh(pitchGeo, pitchMat);
  pitch.rotation.x = -Math.PI / 2;
  pitch.receiveShadow = true;
  group.add(pitch);
  disposables.push(pitchTex, pitchGeo, pitchMat);

  // Realistic Pro 3D Goals with glossy white posts, tension rods & diamond nets
  const netTex = createNetTexture();
  const postMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.18, metalness: 0.78 });
  const netMat = new THREE.MeshStandardMaterial({
    map: netTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0.7,
    side: THREE.DoubleSide,
    depthWrite: false,
    roughness: 0.74,
  });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.55 });
  disposables.push(netTex, postMat, netMat, frameMat);

  const buildGoal = (side: -1 | 1) => {
    const g = new THREE.Group();
    const gx = side * PITCH_HALF_L;
    const postGeo = new THREE.CylinderGeometry(0.125, 0.125, GOAL_HEIGHT, 16);
    const barGeo = new THREE.CylinderGeometry(0.125, 0.125, GOAL_HALF_W * 2 + 0.2, 16);
    const railGeo = new THREE.CylinderGeometry(0.055, 0.055, GOAL_DEPTH + 0.25, 8);
    const backPostGeo = new THREE.CylinderGeometry(0.055, 0.055, GOAL_HEIGHT, 8);
    disposables.push(postGeo, barGeo, railGeo, backPostGeo);

    [-1, 1].forEach((zs) => {
      const p = new THREE.Mesh(postGeo, postMat);
      p.position.set(gx, GOAL_HEIGHT / 2, zs * GOAL_HALF_W);
      p.castShadow = castShadow;
      g.add(p);

      const bp = new THREE.Mesh(backPostGeo, frameMat);
      bp.position.set(gx + side * GOAL_DEPTH, GOAL_HEIGHT / 2, zs * GOAL_HALF_W);
      g.add(bp);

      const topR = new THREE.Mesh(railGeo, frameMat);
      topR.rotation.z = Math.PI / 2;
      topR.position.set(gx + side * GOAL_DEPTH * 0.5, GOAL_HEIGHT, zs * GOAL_HALF_W);
      g.add(topR);

      const botR = new THREE.Mesh(railGeo, frameMat);
      botR.rotation.z = Math.PI / 2;
      botR.position.set(gx + side * GOAL_DEPTH * 0.5, 0.06, zs * GOAL_HALF_W);
      g.add(botR);
    });

    const bar = new THREE.Mesh(barGeo, postMat);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(gx, GOAL_HEIGHT, 0);
    bar.castShadow = castShadow;
    g.add(bar);

    const bGeo = new THREE.PlaneGeometry(GOAL_HALF_W * 2, GOAL_HEIGHT);
    const bn = new THREE.Mesh(bGeo, netMat);
    bn.rotation.y = Math.PI / 2;
    bn.position.set(gx + side * GOAL_DEPTH, GOAL_HEIGHT / 2, 0);
    g.add(bn);

    const tGeo = new THREE.PlaneGeometry(GOAL_DEPTH, GOAL_HALF_W * 2);
    const tn = new THREE.Mesh(tGeo, netMat);
    tn.rotation.x = Math.PI / 2;
    tn.position.set(gx + side * GOAL_DEPTH * 0.5, GOAL_HEIGHT, 0);
    g.add(tn);

    const sGeo = new THREE.PlaneGeometry(GOAL_DEPTH, GOAL_HEIGHT);
    [-1, 1].forEach((zs) => {
      const sn = new THREE.Mesh(sGeo, netMat);
      sn.position.set(gx + side * GOAL_DEPTH * 0.5, GOAL_HEIGHT / 2, zs * GOAL_HALF_W);
      g.add(sn);
    });
    disposables.push(bGeo, tGeo, sGeo);
    return g;
  };
  group.add(buildGoal(-1));
  group.add(buildGoal(1));

  // Corner Flags
  const cornerFlags: THREE.Mesh[] = [];
  const poleGeo = new THREE.CylinderGeometry(0.038, 0.044, 1.56, 8);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xffd900, roughness: 0.3, metalness: 0.28 });
  const clothGeo = new THREE.PlaneGeometry(0.62, 0.38);
  const clothMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.72, side: THREE.DoubleSide });
  disposables.push(poleGeo, poleMat, clothGeo, clothMat);
  [
    [-PITCH_HALF_L, -PITCH_HALF_W],
    [PITCH_HALF_L, -PITCH_HALF_W],
    [-PITCH_HALF_L, PITCH_HALF_W],
    [PITCH_HALF_L, PITCH_HALF_W],
  ].forEach(([cx, cz]) => {
    const p = new THREE.Mesh(poleGeo, poleMat);
    p.position.set(cx, 0.78, cz);
    const f = new THREE.Mesh(clothGeo, clothMat);
    f.position.set(cx + 0.31, 1.38, cz);
    group.add(p, f);
    cornerFlags.push(f);
  });

  // Animated Scrolling eFootball LED Perimeter Boards
  const ledTex = createLedBoardTexture(anisotropy, homeShort, awayShort);
  const ledMat = new THREE.MeshStandardMaterial({
    map: ledTex,
    roughness: 0.32,
    metalness: 0.16,
    emissive: 0xffffff,
    emissiveMap: ledTex,
    emissiveIntensity: 0.58,
  });
  const backMat = new THREE.MeshStandardMaterial({ color: 0x091124, roughness: 0.7 });
  disposables.push(ledTex, ledMat, backMat);

  const sideLedGeo = new THREE.BoxGeometry(PITCH_HALF_L * 2 + 12, 1.35, 0.42);
  [-1, 1].forEach((zs) => {
    const b = new THREE.Mesh(sideLedGeo, [backMat, backMat, backMat, backMat, ledMat, ledMat]);
    b.position.set(0, 0.67, zs * (PITCH_HALF_W + 6.0));
    group.add(b);
  });
  const endLedGeo = new THREE.BoxGeometry(0.42, 1.35, PITCH_HALF_W * 2 + 12.4);
  [-1, 1].forEach((xs) => {
    const b = new THREE.Mesh(endLedGeo, [ledMat, ledMat, backMat, backMat, backMat, backMat]);
    b.position.set(xs * (PITCH_HALF_L + 6.0), 0.67, 0);
    group.add(b);
  });
  disposables.push(sideLedGeo, endLedGeo);

  // Dugouts + Sideline Photographers & Broadcast Cameras
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.36,
    roughness: 0.12,
    metalness: 0.25,
  });
  const benchBaseGeo = new THREE.BoxGeometry(9.0, 1.75, 1.9);
  const camTripodGeo = new THREE.BoxGeometry(0.65, 1.2, 0.65);
  const camMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.6 });
  [-12, 12].forEach((bx) => {
    const dugout = new THREE.Mesh(benchBaseGeo, glassMat);
    dugout.position.set(bx, 0.87, PITCH_HALF_W + 3.4);
    group.add(dugout);
  });
  [-24, 0, 24].forEach((cx) => {
    const c = new THREE.Mesh(camTripodGeo, camMat);
    c.position.set(cx, 0.6, PITCH_HALF_W + 4.2);
    group.add(c);
  });
  disposables.push(glassMat, benchBaseGeo, camTripodGeo, camMat);

  // Massive Multi-Tier PES / Champions League Stadium Bowl
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x202c3d, roughness: 0.88 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x102857, roughness: 0.72 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x182336, roughness: 0.4, metalness: 0.66 });
  const fasciaMat = new THREE.MeshStandardMaterial({
    color: 0xffd900,
    emissive: 0xd9a800,
    emissiveIntensity: 0.32,
    roughness: 0.28,
    metalness: 0.72,
  });
  disposables.push(concreteMat, seatMat, roofMat, fasciaMat);

  const ledRibbonMat = new THREE.MeshStandardMaterial({
    map: ledTex,
    emissive: 0xffffff,
    emissiveMap: ledTex,
    emissiveIntensity: 0.65,
    roughness: 0.35,
  });
  disposables.push(ledRibbonMat);

  const buildStand = (length: number, x: number, z: number, rotY: number, tiers: number, roofed: boolean) => {
    const sg = new THREE.Group();
    sg.position.set(x, 0, z);
    sg.rotation.y = rotY;

    const wallGeo = new THREE.BoxGeometry(length, 2.4, 1.0);
    const w = new THREE.Mesh(wallGeo, concreteMat);
    w.position.y = 1.2;
    sg.add(w);
    disposables.push(wallGeo);

    for (let t = 0; t < tiers; t++) {
      const sGeo = new THREE.BoxGeometry(length, 1.45, 2.2);
      const isRibbon = t === 5;
      const mat = isRibbon ? ledRibbonMat : t === 9 ? fasciaMat : t % 2 === 0 ? seatMat : concreteMat;
      const s = new THREE.Mesh(sGeo, mat);
      s.position.set(0, 1.95 + t * 1.48, 1.1 + t * 1.98);
      s.receiveShadow = true;
      sg.add(s);
      disposables.push(sGeo);
    }

    const totalH = 1.95 + tiers * 1.48;
    const totalD = 1.1 + tiers * 1.98;
    const backGeo = new THREE.BoxGeometry(length + 1.4, totalH + 6.0, 1.3);
    const back = new THREE.Mesh(backGeo, concreteMat);
    back.position.set(0, (totalH + 6.0) / 2, totalD + 1.1);
    sg.add(back);
    disposables.push(backGeo);

    if (roofed) {
      const rGeo = new THREE.BoxGeometry(length + 2.2, 0.85, totalD + 6.0);
      const r = new THREE.Mesh(rGeo, roofMat);
      r.position.set(0, totalH + 6.2, totalD * 0.48);
      r.rotation.x = 0.08;
      sg.add(r);

      const trimGeo = new THREE.BoxGeometry(length + 2.2, 0.56, 0.46);
      const tr = new THREE.Mesh(trimGeo, fasciaMat);
      tr.position.set(0, totalH + 5.7, 0.15);
      sg.add(tr);
      disposables.push(rGeo, trimGeo);
    }
    return sg;
  };

  group.add(buildStand(PITCH_HALF_L * 2 + 40, 0, -(PITCH_HALF_W + 11.2), Math.PI, 12, true));
  group.add(buildStand(PITCH_HALF_W * 2 + 38, -(PITCH_HALF_L + 11.2), 0, -Math.PI / 2, 10, true));
  group.add(buildStand(PITCH_HALF_W * 2 + 38, PITCH_HALF_L + 11.2, 0, Math.PI / 2, 10, true));
  group.add(buildStand(PITCH_HALF_L * 2 + 40, 0, PITCH_HALF_W + 11.2, 0, 5, false));

  // Giant Corner Jumbotron Video Boards
  const jumboFrameGeo = new THREE.BoxGeometry(19, 8.2, 1.2);
  const jumboScreenGeo = new THREE.PlaneGeometry(17.4, 6.8);
  const jumboScreenMat = new THREE.MeshBasicMaterial({ map: ledTex });
  disposables.push(jumboFrameGeo, jumboScreenGeo, jumboScreenMat);
  [
    [-PITCH_HALF_L - 12, 23, -PITCH_HALF_W - 12, Math.PI * 0.25],
    [PITCH_HALF_L + 12, 23, -PITCH_HALF_W - 12, -Math.PI * 0.25],
  ].forEach(([jx, jy, jz, rot]) => {
    const jb = new THREE.Group();
    jb.position.set(jx, jy, jz);
    jb.rotation.y = rot;
    const frame = new THREE.Mesh(jumboFrameGeo, steelMatFallback());
    const scr = new THREE.Mesh(jumboScreenGeo, jumboScreenMat);
    scr.position.z = 0.65;
    jb.add(frame, scr);
    group.add(jb);
  });
  function steelMatFallback() {
    const fm = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.8 });
    disposables.push(fm);
    return fm;
  }

  // Tall Stadium Floodlight Towers with Glowing Halo Sprites
  const glowTex = createFloodlightGlowTexture();
  const spriteMat = new THREE.SpriteMaterial({
    map: glowTex,
    transparent: true,
    opacity: 0.76,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e1,
    emissive: 0xfff3c4,
    emissiveIntensity: 1.7,
  });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.38, metalness: 0.82 });
  const mastGeo = new THREE.CylinderGeometry(0.62, 1.05, 42, 8);
  const headGeo = new THREE.BoxGeometry(12.2, 4.2, 1.2);
  const floodSprites: THREE.Sprite[] = [];
  disposables.push(glowTex, spriteMat, bulbMat, steelMat, mastGeo, headGeo);

  [
    [-PITCH_HALF_L - 22, -PITCH_HALF_W - 22],
    [PITCH_HALF_L + 22, -PITCH_HALF_W - 22],
    [-PITCH_HALF_L - 22, PITCH_HALF_W + 22],
    [PITCH_HALF_L + 22, PITCH_HALF_W + 22],
  ].forEach(([tx, tz]) => {
    const tower = new THREE.Group();
    tower.position.set(tx, 0, tz);
    const m = new THREE.Mesh(mastGeo, steelMat);
    m.position.y = 21;
    const h = new THREE.Mesh(headGeo, steelMat);
    h.position.set(0, 42.5, 0);
    h.lookAt(0, 0, 0);
    const bankGeo = new THREE.PlaneGeometry(10.6, 3.2);
    const bank = new THREE.Mesh(bankGeo, bulbMat);
    bank.position.z = 0.64;
    h.add(bank);
    disposables.push(bankGeo);

    const halo = new THREE.Sprite(spriteMat);
    halo.position.set(0, 42.5, 0);
    halo.scale.set(26, 26, 1);
    floodSprites.push(halo);

    tower.add(m, h, halo);
    group.add(tower);
  });

  // Realistic Two-Part Instanced Spectators (Torso + Head) + Waving Supporters Scarves (~2,400 fans!)
  const fans: { x: number; y: number; z: number; col: number; skin: number; sc: number; scarf: boolean }[] = [];
  const palette = [homeColor, homeColor, awayColor, 0xf8fafc, 0xffd900, 0x38bdf8, 0x1e293b, 0xef4444];
  const skins = [0xf2c9a5, 0xe0ac82, 0xc68652, 0x8d5524];

  for (let t = 0; t < 12; t++) {
    if (t === 5) continue;
    for (let i = 0; i < 114; i++) {
      if (Math.random() < 0.08) continue;
      fans.push({
        x: -66 + i * 1.16 + (Math.random() - 0.5) * 0.3,
        y: 3.0 + t * 1.48,
        z: -(PITCH_HALF_W + 12.4 + t * 1.98) + (Math.random() - 0.5) * 0.3,
        col: palette[Math.floor(Math.random() * (i < 72 ? 5 : palette.length))],
        skin: skins[i % skins.length],
        sc: 0.88 + Math.random() * 0.28,
        scarf: Math.random() < 0.14,
      });
    }
  }
  [-1, 1].forEach((side) => {
    for (let t = 0; t < 10; t++) {
      if (t === 5) continue;
      for (let i = 0; i < 72; i++) {
        if (Math.random() < 0.1) continue;
        fans.push({
          x: side * (PITCH_HALF_L + 12.4 + t * 1.98) + (Math.random() - 0.5) * 0.3,
          y: 3.0 + t * 1.48,
          z: -42 + i * 1.17 + (Math.random() - 0.5) * 0.3,
          col:
            side === -1
              ? Math.random() < 0.7 ? homeColor : palette[Math.floor(Math.random() * palette.length)]
              : Math.random() < 0.7 ? awayColor : palette[Math.floor(Math.random() * palette.length)],
          skin: skins[i % skins.length],
          sc: 0.88 + Math.random() * 0.26,
          scarf: Math.random() < 0.16,
        });
      }
    }
  });

  const bodyGeo = new THREE.CapsuleGeometry(0.28, 0.48, 3, 6);
  const headGeoFan = new THREE.SphereGeometry(0.18, 7, 6);
  const fanBodyMat = new THREE.MeshStandardMaterial({ roughness: 0.8 });
  const fanHeadMat = new THREE.MeshStandardMaterial({ roughness: 0.7 });
  const crowdCount = fans.length;
  const crowdBodyMesh = new THREE.InstancedMesh(bodyGeo, fanBodyMat, crowdCount);
  const crowdHeadMesh = new THREE.InstancedMesh(headGeoFan, fanHeadMat, crowdCount);
  const crowdBaseY = new Float32Array(crowdCount);

  const scarfFans = fans.filter((f) => f.scarf);
  const scarfCount = scarfFans.length;
  const scarfGeo = new THREE.BoxGeometry(0.85, 0.16, 0.08);
  const scarfMat = new THREE.MeshBasicMaterial();
  const scarfMesh = new THREE.InstancedMesh(scarfGeo, scarfMat, Math.max(1, scarfCount));
  const scarfBaseY = new Float32Array(Math.max(1, scarfCount));

  const dummy = new THREE.Object3D();
  const cObj = new THREE.Color();
  for (let i = 0; i < crowdCount; i++) {
    const f = fans[i];
    crowdBaseY[i] = f.y;
    dummy.position.set(f.x, f.y, f.z);
    dummy.scale.setScalar(f.sc);
    dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
    dummy.updateMatrix();
    crowdBodyMesh.setMatrixAt(i, dummy.matrix);
    cObj.setHex(f.col);
    crowdBodyMesh.setColorAt(i, cObj);

    dummy.position.set(f.x, f.y + 0.56 * f.sc, f.z);
    dummy.scale.setScalar(f.sc);
    dummy.updateMatrix();
    crowdHeadMesh.setMatrixAt(i, dummy.matrix);
    cObj.setHex(f.skin);
    crowdHeadMesh.setColorAt(i, cObj);
  }
  for (let i = 0; i < scarfCount; i++) {
    const f = scarfFans[i];
    scarfBaseY[i] = f.y + 0.92 * f.sc;
    dummy.position.set(f.x, scarfBaseY[i], f.z);
    dummy.scale.setScalar(f.sc);
    dummy.rotation.set(0, f.z > 0 || f.z < -PITCH_HALF_W ? 0 : Math.PI / 2, 0);
    dummy.updateMatrix();
    scarfMesh.setMatrixAt(i, dummy.matrix);
    cObj.setHex(i % 2 === 0 ? f.col : 0xffd900);
    scarfMesh.setColorAt(i, cObj);
  }

  crowdBodyMesh.instanceMatrix.needsUpdate = true;
  if (crowdBodyMesh.instanceColor) crowdBodyMesh.instanceColor.needsUpdate = true;
  crowdHeadMesh.instanceMatrix.needsUpdate = true;
  if (crowdHeadMesh.instanceColor) crowdHeadMesh.instanceColor.needsUpdate = true;
  scarfMesh.instanceMatrix.needsUpdate = true;
  if (scarfMesh.instanceColor) scarfMesh.instanceColor.needsUpdate = true;
  crowdBodyMesh.frustumCulled = false;
  crowdHeadMesh.frustumCulled = false;
  scarfMesh.frustumCulled = false;
  group.add(crowdBodyMesh, crowdHeadMesh, scarfMesh);
  disposables.push(bodyGeo, headGeoFan, fanBodyMat, fanHeadMat, scarfGeo, scarfMat);

  // Balanced 3-Point Stadium Lighting scaled for larger 100x66m pitch
  const hemiLight = new THREE.HemisphereLight(0xbadcff, 0x1d3f22, 0.88);
  group.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xf6f9ff, 1.95);
  sunLight.position.set(46, 74, 44);
  sunLight.castShadow = castShadow;
  if (castShadow) {
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 215;
    const sd = 70;
    sunLight.shadow.camera.left = -sd;
    sunLight.shadow.camera.right = sd;
    sunLight.shadow.camera.top = sd;
    sunLight.shadow.camera.bottom = -sd;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.03;
  }
  group.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0x70b8ff, 0.92);
  rimLight.position.set(-46, 32, -44);
  group.add(rimLight);

  const applyTimeOfDay = (mode: TimeOfDay, scene: THREE.Scene) => {
    if (mode === 'day') {
      scene.background = new THREE.Color(0x78b4ec);
      scene.fog = new THREE.FogExp2(0x78b4ec, 0.0036);
      sunLight.color.setHex(0xfff6e0);
      sunLight.intensity = 2.1;
      sunLight.position.set(48, 72, 34);
      hemiLight.color.setHex(0xc4e3ff);
      hemiLight.groundColor.setHex(0x28542a);
      hemiLight.intensity = 0.95;
      rimLight.color.setHex(0x9ed2ff);
      rimLight.intensity = 0.55;
      bulbMat.emissiveIntensity = 0.2;
      ledMat.emissiveIntensity = 0.32;
      floodSprites.forEach((s) => (s.visible = false));
    } else if (mode === 'sunset') {
      scene.background = new THREE.Color(0xd27f54);
      scene.fog = new THREE.FogExp2(0xb86b4a, 0.0044);
      sunLight.color.setHex(0xffbe7a);
      sunLight.intensity = 2.2;
      sunLight.position.set(-64, 28, 22);
      hemiLight.color.setHex(0xffd0b0);
      hemiLight.groundColor.setHex(0x242632);
      hemiLight.intensity = 0.74;
      rimLight.color.setHex(0x7ba4ff);
      rimLight.intensity = 0.85;
      bulbMat.emissiveIntensity = 1.6;
      ledMat.emissiveIntensity = 0.52;
      floodSprites.forEach((s) => (s.visible = true));
    } else {
      scene.background = new THREE.Color(0x060f22);
      scene.fog = new THREE.FogExp2(0x060f22, 0.0046);
      sunLight.color.setHex(0xf2f6ff);
      sunLight.intensity = 1.9;
      sunLight.position.set(34, 64, 42);
      hemiLight.color.setHex(0x4170b5);
      hemiLight.groundColor.setHex(0x16331b);
      hemiLight.intensity = 0.78;
      rimLight.color.setHex(0x60a5fa);
      rimLight.intensity = 1.18;
      bulbMat.emissiveIntensity = 2.5;
      ledMat.emissiveIntensity = 0.76;
      floodSprites.forEach((s) => (s.visible = true));
    }
  };

  const _m = new THREE.Matrix4();
  const _p = new THREE.Vector3();
  const _q = new THREE.Quaternion();
  const _s = new THREE.Vector3();
  let lastCrowd = 0;

  const update = (elapsed: number, dt: number, cheerAmount: number) => {
    ledTex.offset.x = (ledTex.offset.x + dt * 0.045) % 1;

    for (let i = 0; i < cornerFlags.length; i++) {
      cornerFlags[i].rotation.y = Math.sin(elapsed * 4.2 + i * 1.4) * 0.25;
    }

    // Continuous subtle wave + energetic jumping during goals/penalties/chances
    if (elapsed - lastCrowd > (cheerAmount > 0.08 ? 0.06 : 0.14)) {
      lastCrowd = elapsed;
      const bounceAmp = cheerAmount > 0.05 ? 0.62 * cheerAmount : 0.09;
      const step = cheerAmount > 0.05 ? 2 : 5;
      for (let i = 0; i < crowdCount; i += step) {
        const dy = Math.abs(Math.sin(elapsed * (cheerAmount > 0.05 ? 9.5 : 3.2) + i * 0.37)) * bounceAmp;
        crowdBodyMesh.getMatrixAt(i, _m);
        _m.decompose(_p, _q, _s);
        _p.y = crowdBaseY[i] + dy;
        _m.compose(_p, _q, _s);
        crowdBodyMesh.setMatrixAt(i, _m);

        crowdHeadMesh.getMatrixAt(i, _m);
        _m.decompose(_p, _q, _s);
        _p.y = crowdBaseY[i] + dy + 0.56 * _s.y;
        _m.compose(_p, _q, _s);
        crowdHeadMesh.setMatrixAt(i, _m);
      }
      crowdBodyMesh.instanceMatrix.needsUpdate = true;
      crowdHeadMesh.instanceMatrix.needsUpdate = true;

      for (let i = 0; i < scarfCount; i += 2) {
        scarfMesh.getMatrixAt(i, _m);
        _m.decompose(_p, _q, _s);
        _p.y = scarfBaseY[i] + Math.sin(elapsed * (cheerAmount > 0.05 ? 10 : 3.8) + i) * (0.15 + 0.35 * cheerAmount);
        _m.compose(_p, _q, _s);
        scarfMesh.setMatrixAt(i, _m);
      }
      scarfMesh.instanceMatrix.needsUpdate = true;
    }
  };

  return {
    group,
    ledTex,
    crowdBodyMesh,
    crowdHeadMesh,
    crowdBaseY,
    crowdCount,
    scarfMesh,
    scarfBaseY,
    scarfCount,
    cornerFlags,
    floodSprites,
    sunLight,
    hemiLight,
    rimLight,
    applyTimeOfDay,
    update,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
