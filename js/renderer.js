import {
  W, H, getState, LANE_INNER_X, LAUNCH_X, LAUNCH_Y, PF_CENTER,
  DISPENSER_X, DISPENSER_Y, DISPENSER2_X, DISPENSER2_Y, SPINNER_X, SPINNER_Y, KICKBACK_X, KICKBACK_Y,
  RAMP_ENTRY_X, RAMP_ENTRY_Y, RAMP2_ENTRY_X, RAMP2_ENTRY_Y, RAMP3_ENTRY_X, RAMP3_ENTRY_Y,
  LOOP_X, LOOP_Y, LOOP_R,
} from './physics.js';

let canvas, ctx;
let scale = 1;
let offsetX = 0, offsetY = 0;
let scorePopups = [];
let ballTrails = new Map();
let showPreviewBall = false;
let chargePower = -1;
let dispenserReady = true;
let dispenser2Ready = true;
let kickbackLit = true;
let rampActiveTime = 0;
let rampCompleteFlash = 0;
let ramp2ActiveTime = 0;
let ramp2CompleteFlash = 0;
let ramp3ActiveTime = 0;
let ramp3CompleteFlash = 0;
let loopBallPos = null;
let loopFlashTime = 0;

function hexToRgba(hex, a) {
  return `rgba(${parseInt(hex.slice(1,3),16)}, ${parseInt(hex.slice(3,5),16)}, ${parseInt(hex.slice(5,7),16)}, ${a})`;
}

const THEME_DEFS = {
  neon: {
    name: 'NEON',
    preview: 'linear-gradient(135deg, #080820, #4527a0, #00e5ff)',
    colors: {
      bg: '#080820', playfield: '#0c0c30',
      border: '#c62828', borderGlow: 'rgba(198, 40, 40, 0.4)',
      rail: '#1a237e', railEdge: '#283593', wall: '#1a237e', wallGlow: '#3949ab',
      flipper: '#e53935', flipperGlow: 'rgba(229, 57, 53, 0.6)', flipperHighlight: '#ff8a80',
      ball: '#e0e0e0', ballGlow: 'rgba(200, 230, 255, 0.8)', ballHighlight: '#ffffff',
      bumperBase: '#4527a0', bumperRing: '#7c4dff', bumperCap: '#b388ff',
      bumperHit: '#ff4081', bumperHitGlow: 'rgba(255, 64, 129, 0.8)',
      slingBase: '#e65100', slingRubber: '#ff9100', slingGlow: 'rgba(255, 145, 0, 0.5)',
      target: '#76ff03', targetHit: '#ffffff', targetGlow: 'rgba(118, 255, 3, 0.6)',
      dotYellow: '#fdd835', dotBlue: '#42a5f5',
      drain: 'rgba(229, 57, 53, 0.12)',
      lane: 'rgba(66, 165, 245, 0.06)', laneEdge: 'rgba(66, 165, 245, 0.18)',
      centerRing: '#1565c0', centerGlow: 'rgba(21, 101, 192, 0.3)',
      arrow: 'rgba(66, 165, 245, 0.15)',
      powerEmpty: 'rgba(255, 255, 255, 0.12)', powerGlow: 'rgba(255, 64, 129, 0.7)',
      dispenserOff: 'rgba(100, 100, 150, 0.4)',
      dispenserReady: '#fdd835', dispenserReadyGlow: 'rgba(253, 216, 53, 0.7)',
      rampIdle: 'rgba(0, 230, 118, 0.15)', rampActive: '#00e676',
      rampActiveGlow: 'rgba(0, 230, 118, 0.7)', rampFlash: '#ffffff',
      spinnerBar: '#b388ff', spinnerGlow: 'rgba(179, 136, 255, 0.6)',
      kickbackOn: '#00e676', kickbackOnGlow: 'rgba(0, 230, 118, 0.7)',
      kickbackOff: 'rgba(100, 100, 150, 0.3)',
      loopTrack: '#fdd835', loopTrackGlow: 'rgba(253, 216, 53, 0.6)',
      loopBall: '#ffd54f', loopBallGlow: 'rgba(255, 213, 79, 0.9)',
      loopFlash: 'rgba(255, 215, 0, 0.8)',
    },
    css: { bg: '#050510', accent: '#00e5ff', secondary: '#ff4081', highlight: '#ffab40', multiplier: '#76ff03', gameover: '#ff4081', btnFrom: '#00e5ff', btnTo: '#7c4dff' },
  },
  retro: {
    name: 'RETRO',
    preview: 'linear-gradient(135deg, #120800, #b71c1c, #ff8f00)',
    colors: {
      bg: '#120800', playfield: '#1c1005',
      border: '#b71c1c', borderGlow: 'rgba(183, 28, 28, 0.4)',
      rail: '#4e342e', railEdge: '#6d4c41', wall: '#4e342e', wallGlow: '#8d6e63',
      flipper: '#ff8f00', flipperGlow: 'rgba(255, 143, 0, 0.6)', flipperHighlight: '#ffcc80',
      ball: '#e0e0e0', ballGlow: 'rgba(255, 220, 180, 0.8)', ballHighlight: '#ffffff',
      bumperBase: '#b71c1c', bumperRing: '#f44336', bumperCap: '#ff8a80',
      bumperHit: '#fdd835', bumperHitGlow: 'rgba(253, 216, 53, 0.8)',
      slingBase: '#bf360c', slingRubber: '#ff6d00', slingGlow: 'rgba(255, 109, 0, 0.5)',
      target: '#fdd835', targetHit: '#ffffff', targetGlow: 'rgba(253, 216, 53, 0.6)',
      dotYellow: '#ffab00', dotBlue: '#ff8f00',
      drain: 'rgba(183, 28, 28, 0.12)',
      lane: 'rgba(255, 143, 0, 0.06)', laneEdge: 'rgba(255, 143, 0, 0.18)',
      centerRing: '#e65100', centerGlow: 'rgba(230, 81, 0, 0.3)',
      arrow: 'rgba(255, 143, 0, 0.15)',
      powerEmpty: 'rgba(255, 255, 255, 0.12)', powerGlow: 'rgba(255, 109, 0, 0.7)',
      dispenserOff: 'rgba(150, 100, 80, 0.4)',
      dispenserReady: '#fdd835', dispenserReadyGlow: 'rgba(253, 216, 53, 0.7)',
      rampIdle: 'rgba(255, 143, 0, 0.15)', rampActive: '#ff8f00',
      rampActiveGlow: 'rgba(255, 143, 0, 0.7)', rampFlash: '#ffffff',
      spinnerBar: '#ff8a80', spinnerGlow: 'rgba(255, 138, 128, 0.6)',
      kickbackOn: '#fdd835', kickbackOnGlow: 'rgba(253, 216, 53, 0.7)',
      kickbackOff: 'rgba(150, 100, 80, 0.3)',
      loopTrack: '#ff8f00', loopTrackGlow: 'rgba(255, 143, 0, 0.6)',
      loopBall: '#ffcc80', loopBallGlow: 'rgba(255, 204, 128, 0.9)',
      loopFlash: 'rgba(255, 200, 50, 0.8)',
    },
    css: { bg: '#0a0500', accent: '#ff8f00', secondary: '#f44336', highlight: '#fdd835', multiplier: '#ff6d00', gameover: '#f44336', btnFrom: '#ff8f00', btnTo: '#b71c1c' },
  },
  cyber: {
    name: 'CYBER',
    preview: 'linear-gradient(135deg, #000d00, #1b5e20, #00e676)',
    colors: {
      bg: '#000d00', playfield: '#001a00',
      border: '#1b5e20', borderGlow: 'rgba(27, 94, 32, 0.4)',
      rail: '#0d3b0d', railEdge: '#2e7d32', wall: '#0d3b0d', wallGlow: '#388e3c',
      flipper: '#00e676', flipperGlow: 'rgba(0, 230, 118, 0.6)', flipperHighlight: '#b9f6ca',
      ball: '#e0e0e0', ballGlow: 'rgba(180, 255, 200, 0.8)', ballHighlight: '#ffffff',
      bumperBase: '#1b5e20', bumperRing: '#4caf50', bumperCap: '#a5d6a7',
      bumperHit: '#69f0ae', bumperHitGlow: 'rgba(105, 240, 174, 0.8)',
      slingBase: '#004d40', slingRubber: '#00bfa5', slingGlow: 'rgba(0, 191, 165, 0.5)',
      target: '#69f0ae', targetHit: '#ffffff', targetGlow: 'rgba(105, 240, 174, 0.6)',
      dotYellow: '#69f0ae', dotBlue: '#00e676',
      drain: 'rgba(27, 94, 32, 0.12)',
      lane: 'rgba(0, 230, 118, 0.06)', laneEdge: 'rgba(0, 230, 118, 0.18)',
      centerRing: '#2e7d32', centerGlow: 'rgba(46, 125, 50, 0.3)',
      arrow: 'rgba(0, 230, 118, 0.15)',
      powerEmpty: 'rgba(255, 255, 255, 0.12)', powerGlow: 'rgba(0, 230, 118, 0.7)',
      dispenserOff: 'rgba(80, 120, 80, 0.4)',
      dispenserReady: '#69f0ae', dispenserReadyGlow: 'rgba(105, 240, 174, 0.7)',
      rampIdle: 'rgba(0, 230, 118, 0.15)', rampActive: '#00e676',
      rampActiveGlow: 'rgba(0, 230, 118, 0.7)', rampFlash: '#ffffff',
      spinnerBar: '#a5d6a7', spinnerGlow: 'rgba(165, 214, 167, 0.6)',
      kickbackOn: '#69f0ae', kickbackOnGlow: 'rgba(105, 240, 174, 0.7)',
      kickbackOff: 'rgba(80, 120, 80, 0.3)',
      loopTrack: '#00e676', loopTrackGlow: 'rgba(0, 230, 118, 0.6)',
      loopBall: '#b9f6ca', loopBallGlow: 'rgba(185, 246, 202, 0.9)',
      loopFlash: 'rgba(0, 255, 130, 0.8)',
    },
    css: { bg: '#000800', accent: '#00e676', secondary: '#69f0ae', highlight: '#b9f6ca', multiplier: '#00c853', gameover: '#69f0ae', btnFrom: '#00e676', btnTo: '#1b5e20' },
  },
  inferno: {
    name: 'INFERNO',
    preview: 'linear-gradient(135deg, #100200, #bf360c, #fdd835)',
    colors: {
      bg: '#100200', playfield: '#1a0800',
      border: '#e65100', borderGlow: 'rgba(230, 81, 0, 0.4)',
      rail: '#3e2723', railEdge: '#5d4037', wall: '#3e2723', wallGlow: '#6d4c41',
      flipper: '#ff6d00', flipperGlow: 'rgba(255, 109, 0, 0.6)', flipperHighlight: '#ffab40',
      ball: '#e0e0e0', ballGlow: 'rgba(255, 210, 170, 0.8)', ballHighlight: '#ffffff',
      bumperBase: '#bf360c', bumperRing: '#ff5722', bumperCap: '#ff8a65',
      bumperHit: '#fdd835', bumperHitGlow: 'rgba(253, 216, 53, 0.8)',
      slingBase: '#d84315', slingRubber: '#ff3d00', slingGlow: 'rgba(255, 61, 0, 0.5)',
      target: '#fdd835', targetHit: '#ffffff', targetGlow: 'rgba(253, 216, 53, 0.6)',
      dotYellow: '#ffab00', dotBlue: '#ff6d00',
      drain: 'rgba(230, 81, 0, 0.12)',
      lane: 'rgba(255, 109, 0, 0.06)', laneEdge: 'rgba(255, 109, 0, 0.18)',
      centerRing: '#e65100', centerGlow: 'rgba(230, 81, 0, 0.3)',
      arrow: 'rgba(255, 109, 0, 0.15)',
      powerEmpty: 'rgba(255, 255, 255, 0.12)', powerGlow: 'rgba(255, 61, 0, 0.7)',
      dispenserOff: 'rgba(150, 100, 80, 0.4)',
      dispenserReady: '#fdd835', dispenserReadyGlow: 'rgba(253, 216, 53, 0.7)',
      rampIdle: 'rgba(255, 109, 0, 0.15)', rampActive: '#ff6d00',
      rampActiveGlow: 'rgba(255, 109, 0, 0.7)', rampFlash: '#ffffff',
      spinnerBar: '#ff8a65', spinnerGlow: 'rgba(255, 138, 101, 0.6)',
      kickbackOn: '#fdd835', kickbackOnGlow: 'rgba(253, 216, 53, 0.7)',
      kickbackOff: 'rgba(150, 100, 80, 0.3)',
      loopTrack: '#ff6d00', loopTrackGlow: 'rgba(255, 109, 0, 0.6)',
      loopBall: '#ffab40', loopBallGlow: 'rgba(255, 171, 64, 0.9)',
      loopFlash: 'rgba(255, 180, 0, 0.8)',
    },
    css: { bg: '#080100', accent: '#ff6d00', secondary: '#ff3d00', highlight: '#fdd835', multiplier: '#ff9100', gameover: '#ff3d00', btnFrom: '#ff6d00', btnTo: '#bf360c' },
  },
  ocean: {
    name: 'OCEAN',
    preview: 'linear-gradient(135deg, #001020, #006064, #4dd0e1)',
    colors: {
      bg: '#001020', playfield: '#001830',
      border: '#006064', borderGlow: 'rgba(0, 96, 100, 0.4)',
      rail: '#004d40', railEdge: '#00695c', wall: '#004d40', wallGlow: '#00897b',
      flipper: '#00bcd4', flipperGlow: 'rgba(0, 188, 212, 0.6)', flipperHighlight: '#80deea',
      ball: '#e0e0e0', ballGlow: 'rgba(180, 240, 255, 0.8)', ballHighlight: '#ffffff',
      bumperBase: '#00695c', bumperRing: '#26a69a', bumperCap: '#80cbc4',
      bumperHit: '#ff7043', bumperHitGlow: 'rgba(255, 112, 67, 0.8)',
      slingBase: '#00838f', slingRubber: '#00acc1', slingGlow: 'rgba(0, 172, 193, 0.5)',
      target: '#4dd0e1', targetHit: '#ffffff', targetGlow: 'rgba(77, 208, 225, 0.6)',
      dotYellow: '#4dd0e1', dotBlue: '#26c6da',
      drain: 'rgba(0, 96, 100, 0.12)',
      lane: 'rgba(0, 188, 212, 0.06)', laneEdge: 'rgba(0, 188, 212, 0.18)',
      centerRing: '#00838f', centerGlow: 'rgba(0, 131, 143, 0.3)',
      arrow: 'rgba(0, 188, 212, 0.15)',
      powerEmpty: 'rgba(255, 255, 255, 0.12)', powerGlow: 'rgba(255, 112, 67, 0.7)',
      dispenserOff: 'rgba(80, 120, 130, 0.4)',
      dispenserReady: '#4dd0e1', dispenserReadyGlow: 'rgba(77, 208, 225, 0.7)',
      rampIdle: 'rgba(0, 188, 212, 0.15)', rampActive: '#00bcd4',
      rampActiveGlow: 'rgba(0, 188, 212, 0.7)', rampFlash: '#ffffff',
      spinnerBar: '#80cbc4', spinnerGlow: 'rgba(128, 203, 196, 0.6)',
      kickbackOn: '#4dd0e1', kickbackOnGlow: 'rgba(77, 208, 225, 0.7)',
      kickbackOff: 'rgba(80, 120, 130, 0.3)',
      loopTrack: '#00bcd4', loopTrackGlow: 'rgba(0, 188, 212, 0.6)',
      loopBall: '#80deea', loopBallGlow: 'rgba(128, 222, 234, 0.9)',
      loopFlash: 'rgba(0, 220, 255, 0.8)',
    },
    css: { bg: '#000a15', accent: '#4dd0e1', secondary: '#ff7043', highlight: '#26c6da', multiplier: '#80cbc4', gameover: '#ff7043', btnFrom: '#4dd0e1', btnTo: '#006064' },
  },
};

let currentTheme = 'neon';
const C = { ...THEME_DEFS.neon.colors };

function applyCssTheme(t) {
  const s = document.documentElement.style;
  s.setProperty('--bg', t.bg);
  s.setProperty('--accent', t.accent);
  s.setProperty('--accent-glow', hexToRgba(t.accent, 0.8));
  s.setProperty('--accent-glow-soft', hexToRgba(t.accent, 0.6));
  s.setProperty('--accent-glow-dim', hexToRgba(t.accent, 0.3));
  s.setProperty('--accent-bg', hexToRgba(t.accent, 0.15));
  s.setProperty('--secondary', t.secondary);
  s.setProperty('--secondary-glow', hexToRgba(t.secondary, 0.8));
  s.setProperty('--secondary-bg', hexToRgba(t.secondary, 0.3));
  s.setProperty('--secondary-bg-light', hexToRgba(t.secondary, 0.15));
  s.setProperty('--highlight', t.highlight);
  s.setProperty('--highlight-glow', hexToRgba(t.highlight, 0.8));
  s.setProperty('--highlight-glow-soft', hexToRgba(t.highlight, 0.5));
  s.setProperty('--multiplier-color', t.multiplier);
  s.setProperty('--multiplier-glow', hexToRgba(t.multiplier, 0.8));
  s.setProperty('--gameover-color', t.gameover);
  s.setProperty('--gameover-glow', hexToRgba(t.gameover, 0.6));
  s.setProperty('--btn-from', t.btnFrom);
  s.setProperty('--btn-to', t.btnTo);
  s.setProperty('--btn-glow', hexToRgba(t.btnFrom, 0.4));
}

function setTheme(id) {
  if (!THEME_DEFS[id]) return;
  currentTheme = id;
  Object.assign(C, THEME_DEFS[id].colors);
  applyCssTheme(THEME_DEFS[id].css);
}

function getThemeList() {
  return Object.entries(THEME_DEFS).map(([id, t]) => ({ id, name: t.name, preview: t.preview }));
}

function getCurrentTheme() {
  return currentTheme;
}

function initRenderer() {
  canvas = document.getElementById('game-canvas');
  ctx = canvas.getContext('2d');
  resize();
  window.addEventListener('resize', resize);
  return { canvas, ctx };
}

function resize() {
  const cW = window.innerWidth, cH = window.innerHeight;
  const aspect = W / H;
  let cw, ch;
  if (cW / cH < aspect) { cw = cW; ch = cW / aspect; }
  else { ch = cH; cw = cH * aspect; }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = cw * dpr;
  canvas.height = ch * dpr;
  canvas.style.width = cw + 'px';
  canvas.style.height = ch + 'px';
  scale = (cw / W) * dpr;
  offsetX = 0; offsetY = 0;
}

function clear() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
}

function drawBody(body, color, glowColor, glowSize) {
  const v = body.vertices;
  ctx.beginPath();
  ctx.moveTo(v[0].x, v[0].y);
  for (let i = 1; i < v.length; i++) ctx.lineTo(v[i].x, v[i].y);
  ctx.closePath();
  if (glowColor && glowSize) { ctx.shadowColor = glowColor; ctx.shadowBlur = glowSize; }
  ctx.fillStyle = color;
  ctx.fill();
  ctx.shadowBlur = 0;
}

function fillCircle(x, y, r, color, glow, gs) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (glow && gs) { ctx.shadowColor = glow; ctx.shadowBlur = gs; }
  ctx.fillStyle = color;
  ctx.fill();
  ctx.shadowBlur = 0;
}

function strokeCircle(x, y, r, color, lw, glow, gs) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (glow && gs) { ctx.shadowColor = glow; ctx.shadowBlur = gs; }
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.stroke();
  ctx.shadowBlur = 0;
}

// === PLAYFIELD BACKGROUND ART ===

function drawPlayfieldBackground() {
  ctx.fillStyle = C.playfield;
  ctx.fillRect(8, 8, LANE_INNER_X - 12, H - 16);
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, 'rgba(30, 40, 100, 0.15)');
  grad.addColorStop(0.5, 'rgba(10, 10, 40, 0)');
  grad.addColorStop(1, 'rgba(30, 20, 60, 0.1)');
  ctx.fillStyle = grad;
  ctx.fillRect(8, 8, LANE_INNER_X - 12, H - 16);
}

function drawBorderTrim() {
  ctx.strokeStyle = C.border;
  ctx.lineWidth = 3;
  ctx.shadowColor = C.borderGlow;
  ctx.shadowBlur = 6;
  ctx.beginPath(); ctx.moveTo(9, 15); ctx.lineTo(9, H - 15); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(9, 9); ctx.lineTo(LANE_INNER_X - 4, 9); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(LANE_INNER_X - 4, 65); ctx.lineTo(LANE_INNER_X - 4, H - 15); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = C.border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(9, H - 12); ctx.lineTo(PF_CENTER - 45, H - 2);
  ctx.moveTo(PF_CENTER + 45, H - 2); ctx.lineTo(LANE_INNER_X - 4, H - 12);
  ctx.stroke();
}

function drawCenterFeature() {
  const cx = LOOP_X, cy = LOOP_Y, r = 62;
  const now = Date.now();
  const flash = now - loopFlashTime < 800;
  const flashAlpha = flash ? 1 - (now - loopFlashTime) / 800 : 0;

  strokeCircle(cx, cy, r + 6, 'rgba(21, 101, 192, 0.08)', 8, null, 0);

  if (flash) {
    strokeCircle(cx, cy, r, `rgba(255, 215, 0, ${flashAlpha})`, 4, C.loopFlash, 20 * flashAlpha);
  } else {
    strokeCircle(cx, cy, r, C.centerRing, 3, C.centerGlow, 10);
  }
  strokeCircle(cx, cy, r - 10, 'rgba(21, 101, 192, 0.3)', 1.5, null, 0);

  const dotCount = 20;
  for (let i = 0; i < dotCount; i++) {
    const a = (i / dotCount) * Math.PI * 2;
    const dx = cx + (r - 4) * Math.cos(a);
    const dy = cy + (r - 4) * Math.sin(a);
    const pulse = flash
      ? 0.5 + 0.5 * flashAlpha
      : 0.4 + 0.3 * Math.sin(now / 800 + i * 0.5);
    const dotColor = flash
      ? `rgba(255, 215, 0, ${pulse})`
      : `rgba(66, 165, 245, ${pulse})`;
    fillCircle(dx, dy, 2.5, dotColor, null, 0);
  }

  const radGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r - 15);
  radGrad.addColorStop(0, 'rgba(21, 101, 192, 0.12)');
  radGrad.addColorStop(1, 'rgba(21, 101, 192, 0)');
  ctx.fillStyle = radGrad;
  ctx.beginPath(); ctx.arc(cx, cy, r - 15, 0, Math.PI * 2); ctx.fill();

  // "LOOP" label at center
  const labelAlpha = flash ? 0.5 + 0.5 * flashAlpha : 0.3 + 0.1 * Math.sin(now / 1000);
  ctx.fillStyle = flash
    ? `rgba(255, 215, 0, ${0.5 + 0.5 * flashAlpha})`
    : `rgba(66, 165, 245, ${labelAlpha})`;
  ctx.font = 'bold 10px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (flash) { ctx.shadowColor = C.loopFlash; ctx.shadowBlur = 8; }
  ctx.fillText('LOOP', cx, cy);
  ctx.shadowBlur = 0;

  // Entry arrow at the bottom of the ring
  const entryPulse = 0.3 + 0.2 * Math.sin(now / 600);
  ctx.fillStyle = `rgba(253, 216, 53, ${entryPulse})`;
  ctx.beginPath();
  ctx.moveTo(cx - 8, cy + r + 8);
  ctx.lineTo(cx, cy + r - 2);
  ctx.lineTo(cx + 8, cy + r + 8);
  ctx.closePath();
  ctx.fill();
}

function drawLoopBall() {
  if (!loopBallPos) return;
  const { x, y, progress } = loopBallPos;
  const now = Date.now();

  const trailLen = 8;
  for (let i = trailLen; i >= 1; i--) {
    const tp = Math.max(0, progress - i * 0.025);
    const ta = Math.PI / 2 + tp * 2 * Math.PI;
    const tx = LOOP_X + LOOP_R * Math.cos(ta);
    const ty = LOOP_Y + LOOP_R * Math.sin(ta);
    const alpha = (1 - i / trailLen) * 0.5;
    const tr = 12 * (0.3 + 0.7 * (1 - i / trailLen));
    fillCircle(tx, ty, tr, `rgba(255, 213, 79, ${alpha})`, null, 0);
  }

  fillCircle(x, y, 18, 'rgba(255, 213, 79, 0.15)', C.loopBallGlow, 20);
  const bg = ctx.createRadialGradient(x - 3, y - 3, 2, x, y, 12);
  bg.addColorStop(0, '#fff9c4');
  bg.addColorStop(0.6, '#ffd54f');
  bg.addColorStop(1, '#f9a825');
  fillCircle(x, y, 12, bg, C.loopBallGlow, 14);
  fillCircle(x - 3, y - 4, 4, 'rgba(255,255,255,0.85)', null, 0);

  const sparkCount = 3;
  for (let i = 0; i < sparkCount; i++) {
    const sa = (now / 80 + i * (Math.PI * 2 / sparkCount)) % (Math.PI * 2);
    const sr = 16 + Math.sin(now / 100 + i) * 4;
    const sx = x + sr * Math.cos(sa);
    const sy = y + sr * Math.sin(sa);
    fillCircle(sx, sy, 2, `rgba(255, 255, 200, ${0.5 + 0.3 * Math.sin(now / 50 + i)})`, null, 0);
  }
}

function drawLaneDots() {
  for (let y = 200; y < 480; y += 30) {
    const pulse = 0.3 + 0.25 * Math.sin(Date.now() / 600 + y * 0.02);
    fillCircle(52, y, 3, `rgba(253, 216, 53, ${pulse})`, null, 0);
  }
  for (let y = 200; y < 480; y += 30) {
    const pulse = 0.3 + 0.25 * Math.sin(Date.now() / 600 + y * 0.02 + 1);
    fillCircle(304, y, 3, `rgba(253, 216, 53, ${pulse})`, null, 0);
  }
  for (let i = 0; i < 3; i++) {
    const x = 115 + i * 60;
    const pulse = 0.5 + 0.3 * Math.sin(Date.now() / 500 + i);
    fillCircle(x, 78, 3, `rgba(118, 255, 3, ${pulse})`, null, 0);
  }
}

function drawArrows() {
  ctx.lineWidth = 2;
  ctx.strokeStyle = C.arrow;
  for (let y = 440; y < 520; y += 25) {
    ctx.beginPath(); ctx.moveTo(56, y - 8); ctx.lineTo(52, y); ctx.lineTo(56, y + 8); ctx.stroke();
  }
  for (let y = 440; y < 520; y += 25) {
    ctx.beginPath(); ctx.moveTo(290, y - 8); ctx.lineTo(294, y); ctx.lineTo(290, y + 8); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255, 145, 0, 0.12)';
  for (let y = 370; y > 310; y -= 22) {
    ctx.beginPath(); ctx.moveTo(PF_CENTER - 20, y); ctx.lineTo(PF_CENTER, y - 14); ctx.lineTo(PF_CENTER + 20, y); ctx.stroke();
  }
}

function drawSlingDecorations() {
  ctx.strokeStyle = C.slingRubber;
  ctx.lineWidth = 2.5;
  ctx.shadowColor = C.slingGlow;
  ctx.shadowBlur = 6;
  ctx.beginPath(); ctx.moveTo(56, 515); ctx.lineTo(86, 510); ctx.lineTo(62, 570); ctx.closePath(); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = C.slingRubber;
  ctx.shadowColor = C.slingGlow;
  ctx.shadowBlur = 6;
  ctx.beginPath(); ctx.moveTo(286, 515); ctx.lineTo(260, 510); ctx.lineTo(284, 570); ctx.closePath(); ctx.stroke();
  ctx.shadowBlur = 0;
}

// === RAMP ARROWS ===

function drawRampPath() {
  const now = Date.now();
  const active = now - rampActiveTime < 5000;
  const flash = now - rampCompleteFlash < 600;
  const flashAlpha = flash ? 1 - (now - rampCompleteFlash) / 600 : 0;
  const rx = RAMP_ENTRY_X, ry = RAMP_ENTRY_Y;

  const points = [
    { x: rx, y: ry + 70, a: -Math.PI / 2 + 0.15 },
    { x: rx, y: ry, a: -Math.PI / 2 },
    { x: rx - 10, y: ry - 80, a: -Math.PI / 2 - 0.1 },
    { x: rx - 20, y: ry - 155, a: -Math.PI / 2 - 0.1 },
    { x: rx - 30, y: ry - 230, a: -Math.PI / 2 - 0.15 },
    { x: rx - 40, y: ry - 310, a: -Math.PI / 2 - 0.1 },
    { x: rx - 45, y: ry - 385, a: -Math.PI / 2 },
  ];

  // Draw ramp entry gate marker
  const gatePulse = active ? 0.8 : 0.3 + 0.15 * Math.sin(now / 800);
  const gateColor = flash
    ? `rgba(255, 255, 255, ${flashAlpha})`
    : active
      ? `rgba(0, 230, 118, ${gatePulse})`
      : `rgba(0, 230, 118, ${gatePulse})`;
  ctx.strokeStyle = gateColor;
  ctx.lineWidth = 2;
  if (active || flash) { ctx.shadowColor = C.rampActiveGlow; ctx.shadowBlur = 8; }
  ctx.beginPath();
  ctx.moveTo(rx - 20, ry + 10);
  ctx.lineTo(rx - 20, ry - 10);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(rx + 20, ry + 10);
  ctx.lineTo(rx + 20, ry - 10);
  ctx.stroke();
  ctx.shadowBlur = 0;

  points.forEach((p, i) => {
    const wave = active ? 0.7 + 0.3 * Math.sin(now / 150 - i * 0.8) : 0.4 + 0.2 * Math.sin(now / 1200 + i * 0.5);
    let color, glow, gs;

    if (flash) {
      color = `rgba(255, 255, 255, ${flashAlpha * 0.9})`;
      glow = `rgba(255, 255, 255, ${flashAlpha})`;
      gs = 14;
    } else if (active) {
      color = `rgba(0, 230, 118, ${wave})`;
      glow = C.rampActiveGlow;
      gs = 8;
    } else {
      color = `rgba(0, 230, 118, ${wave * 0.5})`;
      glow = null;
      gs = 0;
    }

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.a);

    if (glow && gs) { ctx.shadowColor = glow; ctx.shadowBlur = gs; }
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-5, -6);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.restore();
  });

  // Label always visible
  ctx.fillStyle = active || flash
    ? (flash ? `rgba(255,255,255,${flashAlpha * 0.9})` : 'rgba(0, 230, 118, 0.85)')
    : 'rgba(0, 230, 118, 0.3)';
  ctx.font = 'bold 8px system-ui';
  ctx.textAlign = 'center';
  if (flash) { ctx.shadowColor = 'rgba(255,255,255,0.8)'; ctx.shadowBlur = 10; }
  ctx.fillText('RAMP', rx, ry + 25);
  ctx.shadowBlur = 0;
}

// === LEFT RAMP (RAMP 2) ===

function drawRamp2Path() {
  const now = Date.now();
  const active = now - ramp2ActiveTime < 5000;
  const flash = now - ramp2CompleteFlash < 600;
  const flashAlpha = flash ? 1 - (now - ramp2CompleteFlash) / 600 : 0;
  const rx = RAMP2_ENTRY_X, ry = RAMP2_ENTRY_Y;

  const points = [
    { x: rx, y: ry + 60, a: -Math.PI / 2 - 0.15 },
    { x: rx, y: ry, a: -Math.PI / 2 - 0.1 },
    { x: rx - 8, y: ry - 75, a: -Math.PI / 2 - 0.15 },
    { x: rx - 16, y: ry - 150, a: -Math.PI / 2 - 0.2 },
    { x: rx - 24, y: ry - 225, a: -Math.PI / 2 - 0.15 },
    { x: rx - 30, y: ry - 300, a: -Math.PI / 2 - 0.1 },
    { x: rx - 34, y: ry - 375, a: -Math.PI / 2 },
  ];

  const gatePulse = active ? 0.8 : 0.3 + 0.15 * Math.sin(now / 800);
  const gateColor = flash
    ? `rgba(255, 255, 255, ${flashAlpha})`
    : `rgba(186, 85, 211, ${gatePulse})`;
  ctx.strokeStyle = gateColor;
  ctx.lineWidth = 2;
  if (active || flash) { ctx.shadowColor = 'rgba(186, 85, 211, 0.7)'; ctx.shadowBlur = 8; }
  ctx.beginPath(); ctx.moveTo(rx - 18, ry + 10); ctx.lineTo(rx - 18, ry - 10); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(rx + 18, ry + 10); ctx.lineTo(rx + 18, ry - 10); ctx.stroke();
  ctx.shadowBlur = 0;

  points.forEach((p, i) => {
    const wave = active ? 0.7 + 0.3 * Math.sin(now / 150 - i * 0.8) : 0.4 + 0.2 * Math.sin(now / 1200 + i * 0.5);
    let color, glow, gs;
    if (flash) {
      color = `rgba(255, 255, 255, ${flashAlpha * 0.9})`;
      glow = `rgba(255, 255, 255, ${flashAlpha})`;
      gs = 14;
    } else if (active) {
      color = `rgba(186, 85, 211, ${wave})`;
      glow = 'rgba(186, 85, 211, 0.7)';
      gs = 8;
    } else {
      color = `rgba(186, 85, 211, ${wave * 0.5})`;
      glow = null;
      gs = 0;
    }
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.a);
    if (glow && gs) { ctx.shadowColor = glow; ctx.shadowBlur = gs; }
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(8, 0); ctx.lineTo(-5, -6); ctx.lineTo(-3, 0); ctx.lineTo(-5, 6);
    ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.restore();
  });

  ctx.fillStyle = active || flash
    ? (flash ? `rgba(255,255,255,${flashAlpha * 0.9})` : 'rgba(186, 85, 211, 0.85)')
    : 'rgba(186, 85, 211, 0.3)';
  ctx.font = 'bold 8px system-ui';
  ctx.textAlign = 'center';
  if (flash) { ctx.shadowColor = 'rgba(255,255,255,0.8)'; ctx.shadowBlur = 10; }
  ctx.fillText('LEFT', rx, ry + 25);
  ctx.shadowBlur = 0;
}

// === RIGHT RAMP (RAMP 3) ===

function drawRamp3Path() {
  const now = Date.now();
  const active = now - ramp3ActiveTime < 5000;
  const flash = now - ramp3CompleteFlash < 600;
  const flashAlpha = flash ? 1 - (now - ramp3CompleteFlash) / 600 : 0;
  const rx = RAMP3_ENTRY_X, ry = RAMP3_ENTRY_Y;

  const points = [
    { x: rx, y: ry + 55, a: -Math.PI / 2 + 0.15 },
    { x: rx, y: ry, a: -Math.PI / 2 + 0.1 },
    { x: rx + 4, y: ry - 70, a: -Math.PI / 2 + 0.12 },
    { x: rx + 8, y: ry - 140, a: -Math.PI / 2 + 0.1 },
    { x: rx + 10, y: ry - 210, a: -Math.PI / 2 + 0.05 },
    { x: rx + 12, y: ry - 280, a: -Math.PI / 2 },
    { x: rx + 12, y: ry - 345, a: -Math.PI / 2 },
  ];

  const gatePulse = active ? 0.8 : 0.3 + 0.15 * Math.sin(now / 800);
  const gateColor = flash
    ? `rgba(255, 255, 255, ${flashAlpha})`
    : `rgba(0, 188, 255, ${gatePulse})`;
  ctx.strokeStyle = gateColor;
  ctx.lineWidth = 2;
  if (active || flash) { ctx.shadowColor = 'rgba(0, 188, 255, 0.7)'; ctx.shadowBlur = 8; }
  ctx.beginPath(); ctx.moveTo(rx - 18, ry + 10); ctx.lineTo(rx - 18, ry - 10); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(rx + 18, ry + 10); ctx.lineTo(rx + 18, ry - 10); ctx.stroke();
  ctx.shadowBlur = 0;

  points.forEach((p, i) => {
    const wave = active ? 0.7 + 0.3 * Math.sin(now / 150 - i * 0.8) : 0.4 + 0.2 * Math.sin(now / 1200 + i * 0.5);
    let color, glow, gs;
    if (flash) {
      color = `rgba(255, 255, 255, ${flashAlpha * 0.9})`;
      glow = `rgba(255, 255, 255, ${flashAlpha})`;
      gs = 14;
    } else if (active) {
      color = `rgba(0, 188, 255, ${wave})`;
      glow = 'rgba(0, 188, 255, 0.7)';
      gs = 8;
    } else {
      color = `rgba(0, 188, 255, ${wave * 0.5})`;
      glow = null;
      gs = 0;
    }
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.a);
    if (glow && gs) { ctx.shadowColor = glow; ctx.shadowBlur = gs; }
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(8, 0); ctx.lineTo(-5, -6); ctx.lineTo(-3, 0); ctx.lineTo(-5, 6);
    ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.restore();
  });

  ctx.fillStyle = active || flash
    ? (flash ? `rgba(255,255,255,${flashAlpha * 0.9})` : 'rgba(0, 188, 255, 0.85)')
    : 'rgba(0, 188, 255, 0.3)';
  ctx.font = 'bold 8px system-ui';
  ctx.textAlign = 'center';
  if (flash) { ctx.shadowColor = 'rgba(255,255,255,0.8)'; ctx.shadowBlur = 10; }
  ctx.fillText('RIGHT', rx, ry + 25);
  ctx.shadowBlur = 0;
}

// === SPINNER ===

function drawSpinner(spinnerBody) {
  if (!spinnerBody) return;
  const sx = spinnerBody.position.x, sy = spinnerBody.position.y;
  const angle = spinnerBody.angle;
  const angVel = Math.abs(spinnerBody.angularVelocity);
  const spinning = angVel > 0.02;

  fillCircle(sx, sy, 5, 'rgba(179, 136, 255, 0.5)', null, 0);
  strokeCircle(sx, sy, 4, 'rgba(179, 136, 255, 0.8)', 1, null, 0);

  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(angle);

  const glow = spinning ? Math.min(angVel * 20, 1) : 0.15;
  if (spinning) {
    ctx.shadowColor = C.spinnerGlow;
    ctx.shadowBlur = 6 + angVel * 40;
  }
  ctx.fillStyle = spinning
    ? `rgba(179, 136, 255, ${0.6 + glow * 0.4})`
    : 'rgba(179, 136, 255, 0.5)';
  ctx.fillRect(-24, -3, 48, 6);

  ctx.strokeStyle = spinning ? `rgba(255, 255, 255, ${glow * 0.5})` : 'rgba(255,255,255,0.15)';
  ctx.lineWidth = 1;
  ctx.strokeRect(-24, -3, 48, 6);
  ctx.shadowBlur = 0;

  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(-24, -3, 4, 6);
  ctx.fillRect(20, -3, 4, 6);

  ctx.restore();

  if (spinning && angVel > 0.1) {
    const alpha = Math.min(angVel * 5, 0.3);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.globalAlpha = alpha;
    for (let i = 1; i <= 3; i++) {
      ctx.rotate(-spinnerBody.angularVelocity * i * 2);
      ctx.fillStyle = `rgba(179, 136, 255, ${0.15 / i})`;
      ctx.fillRect(-24, -3, 48, 6);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  ctx.fillStyle = spinning ? `rgba(179, 136, 255, ${0.5 + glow * 0.5})` : 'rgba(200, 200, 255, 0.3)';
  ctx.font = 'bold 7px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText('SPINNER', sx, sy + 18);
}

// === KICKBACK INDICATOR ===

function drawKickback() {
  const kx = KICKBACK_X, ky = KICKBACK_Y;
  const now = Date.now();

  if (kickbackLit) {
    const pulse = 0.6 + 0.4 * Math.sin(now / 500);
    fillCircle(kx, ky, 18, `rgba(0, 230, 118, ${0.06 * pulse})`, null, 0);

    ctx.save();
    ctx.translate(kx, ky);
    ctx.shadowColor = C.kickbackOnGlow;
    ctx.shadowBlur = 8 * pulse;

    ctx.strokeStyle = C.kickbackOn;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-12, 6);
    ctx.lineTo(-12, -6);
    ctx.lineTo(12, -6);
    ctx.lineTo(12, 6);
    ctx.stroke();

    ctx.fillStyle = C.kickbackOn;
    ctx.beginPath();
    ctx.moveTo(-6, -4);
    ctx.lineTo(0, -12);
    ctx.lineTo(6, -4);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.restore();

    ctx.fillStyle = `rgba(0, 230, 118, ${0.7 + pulse * 0.3})`;
    ctx.font = 'bold 7px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('SAVE', kx, ky + 18);
  } else {
    ctx.save();
    ctx.translate(kx, ky);
    ctx.strokeStyle = C.kickbackOff;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, 5);
    ctx.lineTo(-10, -5);
    ctx.lineTo(10, -5);
    ctx.lineTo(10, 5);
    ctx.stroke();
    ctx.fillStyle = C.kickbackOff;
    ctx.beginPath();
    ctx.moveTo(-5, -3);
    ctx.lineTo(0, -10);
    ctx.lineTo(5, -3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

// === DISPENSER ===

function drawDispenserAt(dx, dy, ready) {
  const now = Date.now();

  if (ready) {
    const pulse = 0.6 + 0.4 * Math.sin(now / 400);
    fillCircle(dx, dy, 28, `rgba(253, 216, 53, ${0.06 * pulse})`, null, 0);
    strokeCircle(dx, dy, 26, C.dispenserReady, 2.5, C.dispenserReadyGlow, 10 * pulse);
  } else {
    strokeCircle(dx, dy, 26, C.dispenserOff, 2, null, 0);
  }

  fillCircle(dx, dy, 20, 'rgba(0,0,0,0.35)', null, 0);
  strokeCircle(dx, dy, 14, ready ? 'rgba(253, 216, 53, 0.5)' : 'rgba(100, 100, 150, 0.2)', 1.5, null, 0);

  ctx.fillStyle = ready ? C.dispenserReady : 'rgba(150,150,200,0.3)';
  ctx.font = 'bold 12px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('+', dx, dy - 1);

  ctx.fillStyle = ready ? 'rgba(253, 216, 53, 0.85)' : 'rgba(200, 200, 255, 0.25)';
  ctx.font = 'bold 7px system-ui';
  ctx.fillText('EXTRA', dx, dy + 30);
  ctx.fillText('BALL', dx, dy + 39);
}

function drawDispenser() {
  drawDispenserAt(DISPENSER_X, DISPENSER_Y, dispenserReady);
  drawDispenserAt(DISPENSER2_X, DISPENSER2_Y, dispenser2Ready);
}

// === PHYSICS BODY DRAWING ===

function drawWalls(walls) {
  walls.forEach(w => {
    if (w.label === 'slingshot') {
      drawBody(w, C.slingBase, C.slingGlow, 8);
    } else if (w.label === 'lane_gate') {
      drawBody(w, C.wall, null, 0);
    } else if (w.circleRadius) {
      fillCircle(w.position.x, w.position.y, w.circleRadius, C.rail, C.wallGlow, 3);
    } else {
      drawBody(w, C.rail, C.wallGlow, 3);
      const v = w.vertices;
      ctx.beginPath(); ctx.moveTo(v[0].x, v[0].y);
      for (let i = 1; i < v.length; i++) ctx.lineTo(v[i].x, v[i].y);
      ctx.closePath();
      ctx.strokeStyle = C.railEdge;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  });
}

function drawFlippers(left, right) {
  [left, right].forEach(f => {
    const v = f.vertices;
    ctx.beginPath(); ctx.moveTo(v[0].x, v[0].y);
    for (let i = 1; i < v.length; i++) ctx.lineTo(v[i].x, v[i].y);
    ctx.closePath();
    ctx.shadowColor = C.flipperGlow; ctx.shadowBlur = 10;
    ctx.fillStyle = C.flipper; ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = C.flipperHighlight; ctx.lineWidth = 1; ctx.stroke();
  });
  fillCircle(50, 618, 5, C.flipper, C.flipperGlow, 6);
  fillCircle(300, 618, 5, C.flipper, C.flipperGlow, 6);
  fillCircle(50, 618, 2, C.flipperHighlight, null, 0);
  fillCircle(300, 618, 2, C.flipperHighlight, null, 0);
}

function drawBumpers(bumperList) {
  const now = Date.now();
  bumperList.forEach(b => {
    const dt = now - b.hitTime;
    const hit = dt < 200;
    const flash = hit ? 1 - dt / 200 : 0;
    const r = b.bumperRadius;
    const dr = r + (hit ? flash * 5 : 0);
    const bx = b.position.x, by = b.position.y;
    fillCircle(bx, by, dr + 4, 'rgba(0,0,0,0.3)', null, 0);
    fillCircle(bx, by, dr, hit ? C.bumperHit : C.bumperBase,
      hit ? C.bumperHitGlow : 'rgba(69, 39, 160, 0.5)', hit ? 20 + flash * 15 : 8);
    strokeCircle(bx, by, dr * 0.72, hit ? '#ffffff' : C.bumperRing, 2.5,
      hit ? 'rgba(255,255,255,0.6)' : 'rgba(124, 77, 255, 0.4)', hit ? 8 : 3);
    fillCircle(bx, by, dr * 0.45, hit ? '#ff80ab' : C.bumperCap, null, 0);
    ctx.fillStyle = hit ? '#fff' : 'rgba(255,255,255,0.6)';
    ctx.font = `bold ${Math.round(r * 0.48)}px system-ui`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(b.scoreValue, bx, by);
    fillCircle(bx - r * 0.2, by - r * 0.25, r * 0.15, 'rgba(255,255,255,0.25)', null, 0);
  });
}

function drawTargets(targets) {
  const now = Date.now();
  targets.forEach(t => {
    const dt = now - (t.hitTime || 0);
    const hit = dt < 300;
    const color = hit ? C.targetHit : C.target;
    const glow = hit ? 'rgba(255,255,255,0.8)' : C.targetGlow;
    drawBody(t, color, glow, hit ? 12 : 5);
    if (hit) {
      const alpha = 1 - dt / 300;
      ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
      ctx.lineWidth = 1;
      const v = t.vertices;
      ctx.beginPath(); ctx.moveTo(v[0].x, v[0].y);
      for (let i = 1; i < v.length; i++) ctx.lineTo(v[i].x, v[i].y);
      ctx.closePath(); ctx.stroke();
    }
  });
}

function drawBall(b) {
  if (!b) return;
  const id = b.id;
  if (!ballTrails.has(id)) ballTrails.set(id, []);
  const trail = ballTrails.get(id);

  trail.push({ x: b.position.x, y: b.position.y, t: Date.now() });
  if (trail.length > 18) trail.shift();

  const now = Date.now();
  trail.forEach((p, i) => {
    const age = now - p.t;
    if (age > 350) return;
    const alpha = (1 - age / 350) * 0.25 * (i / trail.length);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 12 * (0.3 + 0.7 * (i / trail.length)), 0, Math.PI * 2);
    ctx.fillStyle = `rgba(200, 230, 255, ${alpha})`;
    ctx.fill();
  });

  fillCircle(b.position.x, b.position.y, 18, 'rgba(200,230,255,0.08)', C.ballGlow, 18);

  const bg = ctx.createRadialGradient(
    b.position.x - 3, b.position.y - 3, 2,
    b.position.x, b.position.y, 12
  );
  bg.addColorStop(0, '#f5f5f5');
  bg.addColorStop(0.6, '#bdbdbd');
  bg.addColorStop(1, '#757575');
  fillCircle(b.position.x, b.position.y, 12, bg, C.ballGlow, 12);

  fillCircle(b.position.x - 3, b.position.y - 4, 4, 'rgba(255,255,255,0.85)', null, 0);
  fillCircle(b.position.x - 1, b.position.y - 2, 2, 'rgba(255,255,255,0.5)', null, 0);
}

function drawDrain() {
  ctx.fillStyle = C.drain;
  ctx.fillRect(35, H - 18, PF_CENTER * 2 - 70, 16);
  const pulse = 0.3 + 0.2 * Math.sin(Date.now() / 400);
  ctx.fillStyle = `rgba(229, 57, 53, ${pulse})`;
  ctx.beginPath();
  ctx.moveTo(PF_CENTER - 30, H - 8); ctx.lineTo(PF_CENTER, H - 18); ctx.lineTo(PF_CENTER + 30, H - 8);
  ctx.closePath(); ctx.fill();
}

function drawLauncherLane() {
  const lx = LANE_INNER_X + 4, rx = W - 10;
  ctx.fillStyle = C.lane;
  ctx.fillRect(lx, 100, rx - lx, H - 140);
  ctx.strokeStyle = C.laneEdge; ctx.lineWidth = 1;
  ctx.setLineDash([3, 5]);
  ctx.beginPath(); ctx.moveTo(lx, 100); ctx.lineTo(lx, H - 35); ctx.stroke();
  ctx.setLineDash([]);
  const ax = LAUNCH_X;
  ctx.strokeStyle = 'rgba(66, 165, 245, 0.1)'; ctx.lineWidth = 2;
  for (let y = H - 100; y > 140; y -= 40) {
    ctx.beginPath(); ctx.moveTo(ax - 5, y); ctx.lineTo(ax, y - 8); ctx.lineTo(ax + 5, y); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(198, 40, 40, 0.25)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(rx, 50); ctx.lineTo(rx, H - 10); ctx.stroke();
}

function drawPowerMeter() {
  if (chargePower < 0) return;
  const mx = W - 16, my = 200, mh = 350, mw = 8;
  const fh = mh * chargePower;
  ctx.fillStyle = C.powerEmpty;
  ctx.fillRect(mx - mw / 2, my, mw, mh);
  const g = ctx.createLinearGradient(0, my + mh, 0, my);
  g.addColorStop(0, '#42a5f5'); g.addColorStop(0.5, '#fdd835'); g.addColorStop(1, '#e53935');
  ctx.fillStyle = g;
  ctx.shadowColor = C.powerGlow; ctx.shadowBlur = 8;
  ctx.fillRect(mx - mw / 2, my + mh - fh, mw, fh);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    const ny = my + mh * (1 - i / 4);
    ctx.beginPath(); ctx.moveTo(mx - mw / 2 - 2, ny); ctx.lineTo(mx + mw / 2 + 2, ny); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.font = 'bold 8px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('PWR', mx, my - 5);
}

function drawScorePopups() {
  const now = Date.now();
  scorePopups = scorePopups.filter(p => now - p.startTime < p.duration);
  scorePopups.forEach(p => {
    const prog = (now - p.startTime) / p.duration;
    const a = 1 - prog;
    ctx.font = `bold ${p.big ? 20 : 16}px system-ui`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = p.color ? p.color : 'rgba(255,255,255,0.8)';
    ctx.shadowBlur = 6;
    ctx.fillStyle = p.color ? p.color.replace(/[\d.]+\)$/, `${a})`) : `rgba(255,255,255,${a})`;
    ctx.fillText(p.text || `+${p.value}`, p.x, p.y - prog * 35);
    ctx.shadowBlur = 0;
  });
}

function addScorePopup(x, y, value, opts = {}) {
  scorePopups.push({
    x, y, value, startTime: Date.now(),
    duration: opts.duration || 800,
    text: opts.text || null,
    color: opts.color || null,
    big: opts.big || false,
  });
}

// === MAIN RENDER ===

function render() {
  const state = getState();
  clear();

  drawPlayfieldBackground();
  drawBorderTrim();
  drawCenterFeature();
  drawLaneDots();
  drawArrows();
  drawRampPath();
  drawRamp2Path();
  drawRamp3Path();
  drawSlingDecorations();
  drawDispenser();
  drawSpinner(state.spinner);
  drawKickback();
  drawLauncherLane();
  drawDrain();

  if (state.bodies.walls) drawWalls(state.bodies.walls);
  if (state.bodies.targets) drawTargets(state.bodies.targets);
  drawBumpers(state.bumpers);
  drawFlippers(state.leftFlipper, state.rightFlipper);

  const activeBallIds = new Set();
  for (const b of state.balls) {
    drawBall(b);
    activeBallIds.add(b.id);
  }
  for (const id of ballTrails.keys()) {
    if (!activeBallIds.has(id)) ballTrails.delete(id);
  }

  if (showPreviewBall && state.balls.length === 0) {
    const pulse = 0.7 + 0.3 * Math.sin(Date.now() / 300);
    fillCircle(LAUNCH_X, LAUNCH_Y, 12, `rgba(224, 224, 224, ${pulse})`, C.ballGlow, 12 * pulse);
  }

  drawLoopBall();
  drawPowerMeter();
  drawScorePopups();
}

function clearTrail() { ballTrails.clear(); }
function setPreviewBall(show) { showPreviewBall = show; }
function setChargePower(power) { chargePower = power; }
function setDispenserReady(ready) { dispenserReady = ready; }
function setDispenser2Ready(ready) { dispenser2Ready = ready; }
function setKickbackLit(lit) { kickbackLit = lit; }
function setRampActive() { rampActiveTime = Date.now(); }
function flashRampComplete() { rampCompleteFlash = Date.now(); }
function setRamp2Active() { ramp2ActiveTime = Date.now(); }
function flashRamp2Complete() { ramp2CompleteFlash = Date.now(); }
function setRamp3Active() { ramp3ActiveTime = Date.now(); }
function flashRamp3Complete() { ramp3CompleteFlash = Date.now(); }
function setLoopBallPos(pos) { loopBallPos = pos; }
function flashLoopComplete() { loopFlashTime = Date.now(); }

export {
  initRenderer, render, resize, addScorePopup, clearTrail,
  setPreviewBall, setChargePower, setDispenserReady, setDispenser2Ready,
  setKickbackLit, setRampActive, flashRampComplete,
  setRamp2Active, flashRamp2Complete, setRamp3Active, flashRamp3Complete,
  setLoopBallPos, flashLoopComplete,
  setTheme, getThemeList, getCurrentTheme,
  W, H,
};
