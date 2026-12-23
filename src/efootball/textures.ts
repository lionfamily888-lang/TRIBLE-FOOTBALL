import * as THREE from 'three';
import { KitPattern } from './types';

function toColorTex(canvas: HTMLCanvasElement, anisotropy: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createHighResPitchTexture(anisotropy: number): THREE.CanvasTexture {
  const W = 2048;
  const H = 1320;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;

  // Rich stadium outer turf apron
  ctx.fillStyle = '#185422';
  ctx.fillRect(0, 0, W, H);

  const padX = 112;
  const padY = 84;
  const pw = W - padX * 2;
  const ph = H - padY * 2;

  // Dual-tone European stadium mowed lawn stripes (20 crisp stripes)
  const stripes = 20;
  const sw = pw / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#1f742a' : '#2a8f34';
    ctx.fillRect(padX + i * sw, padY, sw + 0.6, ph);
  }

  // Subtle cross-mow directional light bands (gives authentic broadcast realism)
  const cross = 12;
  const ch = ph / cross;
  for (let j = 0; j < cross; j++) {
    ctx.fillStyle = j % 2 === 0 ? 'rgba(255,255,230,0.032)' : 'rgba(5,24,8,0.036)';
    ctx.fillRect(padX, padY + j * ch, pw, ch);
  }

  // Fine organic grass blade micro-texture (zero flat plastic look!)
  for (let i = 0; i < 24000; i++) {
    const gx = Math.random() * W;
    const gy = Math.random() * H;
    ctx.fillStyle = Math.random() > 0.48 ? 'rgba(225,255,190,0.045)' : 'rgba(8,30,10,0.065)';
    ctx.fillRect(gx, gy, 2, 2);
  }

  // Subtle worn turf patches inside goalmouths & center spot
  const wear = (cx: number, cy: number, r: number, a: number) => {
    const g = ctx.createRadialGradient(cx, cy, r * 0.12, cx, cy, r);
    g.addColorStop(0, `rgba(116,102,62,${a})`);
    g.addColorStop(1, 'rgba(116,102,62,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  };
  wear(padX + 64, H / 2, 140, 0.22);
  wear(W - padX - 64, H / 2, 140, 0.22);
  wear(W / 2, H / 2, 76, 0.09);

  // Subtle radial stadium floodlight vignette on pitch surface
  const vig = ctx.createRadialGradient(W / 2, H / 2, pw * 0.25, W / 2, H / 2, pw * 0.72);
  vig.addColorStop(0, 'rgba(255,255,240,0.05)');
  vig.addColorStop(1, 'rgba(0,0,0,0.12)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  // Crisp pure white painted chalk markings
  ctx.strokeStyle = 'rgba(252,253,251,0.96)';
  ctx.fillStyle = 'rgba(252,253,251,0.96)';
  ctx.lineWidth = 7;

  ctx.strokeRect(padX, padY, pw, ph);

  // Technical areas beside near touchline
  ctx.lineWidth = 4;
  ctx.strokeRect(W / 2 - 220, H - padY + 14, 150, 38);
  ctx.strokeRect(W / 2 + 70, H - padY + 14, 150, 38);

  // Halfway line
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(W / 2, padY);
  ctx.lineTo(W / 2, padY + ph);
  ctx.stroke();

  const unitX = pw / 68;
  const unitY = ph / 44;

  // Center circle & spot
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, 6.2 * unitX, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, 10, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes
  const boxW = 11.5 * unitX;
  const boxH = 25 * unitY;
  const boxY = H / 2 - boxH / 2;
  ctx.strokeRect(padX, boxY, boxW, boxH);
  ctx.strokeRect(W - padX - boxW, boxY, boxW, boxH);

  // 6-yard boxes
  const sixW = 4.2 * unitX;
  const sixH = 12.4 * unitY;
  const sixY = H / 2 - sixH / 2;
  ctx.strokeRect(padX, sixY, sixW, sixH);
  ctx.strokeRect(W - padX - sixW, sixY, sixW, sixH);

  // Penalty spots & arcs
  const penL = padX + 7.8 * unitX;
  const penR = W - padX - 7.8 * unitX;
  ctx.beginPath();
  ctx.arc(penL, H / 2, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(penR, H / 2, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(penL, H / 2, 6.0 * unitX, -0.92, 0.92);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(penR, H / 2, 6.0 * unitX, Math.PI - 0.92, Math.PI + 0.92);
  ctx.stroke();

  // Corner arcs
  const cr = 28;
  ctx.beginPath(); ctx.arc(padX, padY, cr, 0, Math.PI / 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(padX + pw, padY, cr, Math.PI / 2, Math.PI); ctx.stroke();
  ctx.beginPath(); ctx.arc(padX, padY + ph, cr, -Math.PI / 2, 0); ctx.stroke();
  ctx.beginPath(); ctx.arc(padX + pw, padY + ph, cr, Math.PI, Math.PI * 1.5); ctx.stroke();

  return toColorTex(c, anisotropy);
}

export function createMatchBallTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 256);

  // Modern seamless panel lines
  ctx.strokeStyle = 'rgba(15,23,42,0.28)';
  ctx.lineWidth = 3;
  for (let x = 0; x < 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 32, 128);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }

  // Iconic electric blue & gold tournament ball panels
  const drawStar = (cx: number, cy: number, r: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  };

  [64, 192, 320, 448].forEach((cx, i) => {
    drawStar(cx, 72, 27, i % 2 === 0 ? '#0b1e6b' : '#14213d');
    drawStar(cx + 32, 184, 25, i % 2 === 0 ? '#ffd900' : '#0b1e6b');
  });
  drawStar(0, 128, 22, '#14213d');
  drawStar(256, 128, 24, '#ffd900');
  drawStar(512, 128, 22, '#14213d');

  return toColorTex(c, anisotropy);
}

export function createNetTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(248,250,252,0.92)';
  ctx.lineWidth = 4;
  for (let i = -128; i <= 256; i += 16) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 128, 128); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(i, 128); ctx.lineTo(i + 128, 0); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 2.6);
  return tex;
}

export function createLedBoardTexture(anisotropy: number, homeShort: string, awayShort: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 96;
  const ctx = c.getContext('2d')!;

  const blocks = [
    { bg: '#07124a', fg: '#ffd900', text: 'TRIBLE FOOTBALL' },
    { bg: '#1532b8', fg: '#ffffff', text: `${homeShort} × ${awayShort}` },
    { bg: '#091124', fg: '#00f0ff', text: 'WORLD LEAGUES' },
    { bg: '#d4af37', fg: '#050b1f', text: 'CHAMPIONS LIVE' },
  ];
  const bw = c.width / blocks.length;
  blocks.forEach((b, i) => {
    ctx.fillStyle = b.bg;
    ctx.fillRect(i * bw, 0, bw, c.height);
    ctx.fillStyle = b.fg;
    ctx.font = '700 38px "Barlow Condensed", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.text, i * bw + bw / 2, c.height / 2 + 2);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(i * bw, 0, 3, c.height);
  });

  const tex = toColorTex(c, anisotropy);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(4, 1);
  return tex;
}

export function createProJerseyTexture(
  primaryColor: number,
  secondaryColor: number,
  pattern: KitPattern,
  squadNumber: number,
  anisotropy: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const c1 = `#${primaryColor.toString(16).padStart(6, '0')}`;
  const c2 = `#${secondaryColor.toString(16).padStart(6, '0')}`;

  ctx.fillStyle = c1;
  ctx.fillRect(0, 0, 256, 256);

  if (pattern === 'stripes') {
    ctx.fillStyle = c2;
    for (let x = 0; x < 256; x += 42) ctx.fillRect(x, 0, 21, 256);
  } else if (pattern === 'hoops') {
    ctx.fillStyle = c2;
    ctx.fillRect(0, 92, 256, 56);
  } else if (pattern === 'halves') {
    ctx.fillStyle = c2;
    ctx.fillRect(128, 0, 128, 256);
  } else if (pattern === 'sash') {
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(54, 0);
    ctx.lineTo(256, 200);
    ctx.lineTo(256, 256);
    ctx.lineTo(200, 256);
    ctx.lineTo(0, 56);
    ctx.closePath();
    ctx.fill();
  }

  // Collar & shoulder trim
  ctx.fillStyle = c2;
  ctx.fillRect(0, 0, 256, 18);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0, 232, 256, 24);

  // Subtle geometric fabric sheen
  const sheen = ctx.createLinearGradient(0, 0, 0, 256);
  sheen.addColorStop(0, 'rgba(255,255,255,0.08)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.14)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 256, 256);

  const lum = (col: number) => (((col >> 16) & 255) * 299 + ((col >> 8) & 255) * 587 + (col & 255) * 114) / 1000;
  const avg = pattern === 'solid' ? lum(primaryColor) : (lum(primaryColor) + lum(secondaryColor)) * 0.5;
  const fg = avg > 145 ? '#0f172a' : '#f8fafc';
  const stroke = avg > 145 ? '#f8fafc' : '#090d16';

  // Bold broadcast squad number
  ctx.font = '700 88px "Barlow Condensed", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 6;
  ctx.strokeStyle = stroke;
  ctx.strokeText(String(squadNumber), 128, 134);
  ctx.fillStyle = fg;
  ctx.fillText(String(squadNumber), 128, 134);

  return toColorTex(c, anisotropy);
}

export function createFloodlightGlowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(255,252,232,0.95)');
  g.addColorStop(0.35, 'rgba(215,232,255,0.4)');
  g.addColorStop(1, 'rgba(180,210,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSoftShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  g.addColorStop(0, 'rgba(5,12,8,0.62)');
  g.addColorStop(0.55, 'rgba(5,12,8,0.28)');
  g.addColorStop(1, 'rgba(5,12,8,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export function createPlayerNameTexture(
  name: string,
  number: number,
  team: 'user' | 'opp',
  active: boolean
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);

  const label = name.length > 13 ? name.slice(0, 12) + '.' : name;
  ctx.font = '800 28px "Barlow Condensed", "Cairo", Arial, sans-serif';
  const textW = ctx.measureText(label).width;
  const boxW = Math.min(248, Math.max(118, textW + 62));
  const bx = (c.width - boxW) / 2;
  const by = 12;
  const bh = 40;
  const r = 8;

  ctx.beginPath();
  ctx.moveTo(bx + r, by);
  ctx.lineTo(bx + boxW - r, by);
  ctx.quadraticCurveTo(bx + boxW, by, bx + boxW, by + r);
  ctx.lineTo(bx + boxW, by + bh - r);
  ctx.quadraticCurveTo(bx + boxW, by + bh, bx + boxW - r, by + bh);
  ctx.lineTo(bx + r, by + bh);
  ctx.quadraticCurveTo(bx, by + bh, bx, by + bh - r);
  ctx.lineTo(bx, by + r);
  ctx.quadraticCurveTo(bx, by, bx + r, by);
  ctx.closePath();

  ctx.fillStyle = active
    ? 'rgba(7, 26, 78, 0.94)'
    : team === 'user'
    ? 'rgba(5, 13, 36, 0.78)'
    : 'rgba(42, 10, 16, 0.78)';
  ctx.fill();
  ctx.lineWidth = active ? 3.5 : 2;
  ctx.strokeStyle = active ? '#00f0ff' : team === 'user' ? 'rgba(255,217,0,0.62)' : 'rgba(248,113,113,0.62)';
  ctx.stroke();

  // Squad number chip
  ctx.fillStyle = active ? '#00f0ff' : team === 'user' ? '#ffd900' : '#ef4444';
  ctx.fillRect(bx + 5, by + 5, 34, bh - 10);
  ctx.fillStyle = active || team === 'user' ? '#050b1f' : '#ffffff';
  ctx.font = '900 22px "Barlow Condensed", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(number), bx + 22, by + bh / 2 + 1);

  // Player surname
  ctx.fillStyle = active ? '#ffffff' : 'rgba(248,250,252,0.94)';
  ctx.font = '800 25px "Barlow Condensed", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label.toUpperCase(), bx + 46, by + bh / 2 + 1);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

