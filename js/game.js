import {
  initPhysics, launchBall, removeAllBalls, removeSingleBall, spawnExtraBall,
  activateFlipper, deactivateFlipper, applyBumperForce,
  step, getState, W, H, PF_CENTER, LANE_INNER_X,
  DISPENSER_X, DISPENSER_Y, SPINNER_X, SPINNER_Y, KICKBACK_X, KICKBACK_Y,
  RAMP_ENTRY_X, RAMP_ENTRY_Y, LOOP_X, LOOP_Y, LOOP_R,
  balls,
} from './physics.js';
import {
  initRenderer, render, addScorePopup, clearTrail,
  setPreviewBall, setChargePower, setDispenserReady,
  setKickbackLit, setRampActive, flashRampComplete,
  setLoopBallPos, flashLoopComplete,
  setTheme, getThemeList, getCurrentTheme,
} from './renderer.js';
import { initInput } from './input.js';
import Audio from './audio.js';

const STATES = { MENU: 'menu', READY: 'ready', CHARGING: 'charging', PLAYING: 'playing', DRAIN: 'drain', GAMEOVER: 'gameover' };
const TOTAL_BALLS = 3;
const SCORE_MILESTONES = [5000, 15000, 30000, 50000];
const CHARGE_PERIOD = 1200;
const DISPENSER_COOLDOWN = 3000;
const ORBIT_TIMEOUT = 5000;
const SPINNER_SCORE_PER_HALF = 50;
const RAMP_COOLDOWN = 1500;
const LOOP_DURATION = 900;
const TUNNEL_STUCK_FRAMES = 90;

let state = STATES.MENU;
let score = 0;
let ballsLeft = TOTAL_BALLS;
let highScore = parseInt(localStorage.getItem('pinball_highscore') || '0', 10);
let lastMilestone = 0;
let multiplier = 1;
let multiplierTimer = 0;
let lastTime = 0;
let paused = false;
let chargeStart = 0;
let lastDispenserTime = 0;

let orbitActive = false;
let orbitStartTime = 0;
let kickbackAvailable = true;
let spinnerRotation = 0;
let lastSpinnerAngle = 0;
let comboCount = 0;
let lastComboTime = 0;
let lastRampTime = 0;
let loopAnimating = false;
let loopStartTime = 0;

const els = {};

function cacheDom() {
  els.scoreValue = document.getElementById('score-value');
  els.ballsValue = document.getElementById('balls-value');
  els.highScoreValue = document.getElementById('high-score-value');
  els.menuOverlay = document.getElementById('menu-overlay');
  els.menuHighScore = document.getElementById('menu-high-score');
  els.gameoverOverlay = document.getElementById('gameover-overlay');
  els.finalScore = document.getElementById('final-score');
  els.newHighScore = document.getElementById('new-high-score');
  els.launchBtn = document.getElementById('launch-btn');
  els.startBtn = document.getElementById('start-btn');
  els.replayBtn = document.getElementById('replay-btn');
  els.landscapeWarning = document.getElementById('landscape-warning');
  els.multiplierDisplay = document.getElementById('multiplier-display');
  els.multiplierValue = document.getElementById('multiplier-value');
  els.themeOptions = document.getElementById('theme-options');
}

function updateHUD() {
  els.scoreValue.textContent = score.toLocaleString();
  els.ballsValue.textContent = ballsLeft;
  els.highScoreValue.textContent = highScore.toLocaleString();
  if (els.multiplierDisplay) {
    els.multiplierDisplay.classList.toggle('hidden', multiplier <= 1);
    els.multiplierValue.textContent = `x${multiplier.toFixed(1)}`;
  }
}

function setState(newState) {
  state = newState;
  els.menuOverlay.classList.toggle('hidden', state !== STATES.MENU);
  els.gameoverOverlay.classList.toggle('hidden', state !== STATES.GAMEOVER);
  const showLaunch = state === STATES.READY || state === STATES.CHARGING;
  els.launchBtn.classList.toggle('hidden', !showLaunch);
  els.launchBtn.textContent = state === STATES.CHARGING ? 'RELEASE!' : 'HOLD TO LAUNCH';
}

function startGame() {
  Audio.init();
  score = 0;
  ballsLeft = TOTAL_BALLS;
  multiplier = 1;
  multiplierTimer = 0;
  lastMilestone = 0;
  lastDispenserTime = 0;
  lastRampTime = 0;
  orbitActive = false;
  kickbackAvailable = true;
  comboCount = 0;
  spinnerRotation = 0;
  loopAnimating = false;
  setLoopBallPos(null);
  setKickbackLit(true);
  updateHUD();
  prepareBall();
}

function prepareBall() {
  clearTrail();
  setPreviewBall(true);
  setChargePower(-1);
  kickbackAvailable = true;
  setKickbackLit(true);
  orbitActive = false;
  spinnerRotation = 0;
  lastSpinnerAngle = 0;
  comboCount = 0;
  loopAnimating = false;
  setLoopBallPos(null);
  setState(STATES.READY);
}

function getChargePower() {
  const elapsed = Date.now() - chargeStart;
  const t = (elapsed % CHARGE_PERIOD) / CHARGE_PERIOD;
  return 0.5 - 0.5 * Math.cos(t * Math.PI * 2);
}

function handleLaunchStart() {
  if (state !== STATES.READY) return;
  chargeStart = Date.now();
  setState(STATES.CHARGING);
}

function handleLaunchRelease() {
  if (state !== STATES.CHARGING) return;
  const power = getChargePower();
  setPreviewBall(false);
  setChargePower(-1);
  launchBall(power);
  Audio.launch();
  setState(STATES.PLAYING);
}

function handleFlipperChange(side, active) {
  if (state !== STATES.PLAYING && state !== STATES.READY && state !== STATES.CHARGING) return;
  if (active) { activateFlipper(side); Audio.flipperUp(); }
  else { deactivateFlipper(side); Audio.flipperDown(); }
}

function tickCombo() {
  const now = Date.now();
  if (now - lastComboTime < 2000) {
    comboCount++;
  } else {
    comboCount = 1;
  }
  lastComboTime = now;
  if (comboCount >= 3) {
    const bonus = comboCount * 100;
    addScore(bonus, PF_CENTER, 400, {
      text: `COMBO x${comboCount}!`,
      color: 'rgba(255, 215, 0, 1)',
      big: true,
      duration: 1000,
    });
  }
}

function addScore(value, x, y, popupOpts) {
  const points = Math.round(value * multiplier);
  score += points;
  if (popupOpts) {
    addScorePopup(x, y, points, popupOpts);
  } else {
    addScorePopup(x, y, points);
  }

  for (const ms of SCORE_MILESTONES) {
    if (score >= ms && lastMilestone < ms) {
      lastMilestone = ms;
      Audio.milestone();
      multiplier = Math.min(multiplier + 0.5, 4);
      multiplierTimer = Date.now();
    }
  }
  updateHUD();
}

function handleDispenserHit(ballBody) {
  const now = Date.now();
  if (now - lastDispenserTime < DISPENSER_COOLDOWN) {
    addScore(100, DISPENSER_X, DISPENSER_Y - 30);
    return;
  }
  lastDispenserTime = now;
  setDispenserReady(false);

  const dir = Matter.Vector.normalise(Matter.Vector.sub(ballBody.position, { x: DISPENSER_X, y: DISPENSER_Y }));
  Matter.Body.applyForce(ballBody, ballBody.position, { x: dir.x * 0.008, y: dir.y * 0.008 });

  Audio.multiballActivate();
  addScore(500, DISPENSER_X, DISPENSER_Y - 30);

  setTimeout(() => {
    const angle = -0.3 + Math.random() * 0.6;
    spawnExtraBall(DISPENSER_X, DISPENSER_Y + 28, Math.sin(angle) * 5, 6);
  }, 200);

  setTimeout(() => setDispenserReady(true), DISPENSER_COOLDOWN);
}

function handleRampEntry(ballBody) {
  const now = Date.now();
  if (now - lastRampTime < RAMP_COOLDOWN) return;
  if (loopAnimating) return;
  if (ballBody.velocity.y > -2) return;
  lastRampTime = now;

  const speed = Math.abs(ballBody.velocity.y);

  if (speed >= 8) {
    loopAnimating = true;
    loopStartTime = now;
    removeSingleBall(ballBody);
    setRampActive();

    addScore(500, RAMP_ENTRY_X, RAMP_ENTRY_Y - 30, {
      text: 'LOOP!',
      color: 'rgba(255, 215, 0, 1)',
      big: true,
      duration: 800,
    });
    Audio.rampComplete();
    tickCombo();
  } else {
    Audio.rampComplete();
    flashRampComplete();
    setRampActive();

    addScore(500, RAMP_ENTRY_X, RAMP_ENTRY_Y - 30, {
      text: 'RAMP!',
      color: 'rgba(0, 230, 118, 1)',
      big: true,
      duration: 1000,
    });
    tickCombo();

    orbitActive = true;
    orbitStartTime = now;

    const vy = Math.min(ballBody.velocity.y, -10);
    Matter.Body.setVelocity(ballBody, { x: ballBody.velocity.x * 0.7, y: vy });
  }
}

function handleRampExit() {
  if (!orbitActive) return;
  if (Date.now() - orbitStartTime > ORBIT_TIMEOUT) {
    orbitActive = false;
    return;
  }
  orbitActive = false;

  addScore(500, PF_CENTER, 60, {
    text: 'RAMP BONUS!',
    color: 'rgba(0, 230, 118, 1)',
    big: true,
    duration: 1200,
  });
  tickCombo();

  if (!kickbackAvailable) {
    kickbackAvailable = true;
    setKickbackLit(true);
    addScorePopup(KICKBACK_X + 20, KICKBACK_Y, 0, {
      text: 'SAVE LIT',
      color: 'rgba(0, 230, 118, 1)',
      duration: 800,
    });
  }
}

function updateLoopAnimation() {
  if (!loopAnimating) return;
  const elapsed = Date.now() - loopStartTime;
  const progress = Math.min(elapsed / LOOP_DURATION, 1);

  const angle = Math.PI / 2 + progress * 2 * Math.PI;
  const bx = LOOP_X + LOOP_R * Math.cos(angle);
  const by = LOOP_Y + LOOP_R * Math.sin(angle);
  setLoopBallPos({ x: bx, y: by, progress });

  if (progress >= 1) {
    loopAnimating = false;
    setLoopBallPos(null);
    flashLoopComplete();

    spawnExtraBall(LOOP_X, LOOP_Y - LOOP_R - 5, 0, -12);

    addScore(1000, LOOP_X, LOOP_Y, {
      text: 'LOOP COMPLETE!',
      color: 'rgba(255, 215, 0, 1)',
      big: true,
      duration: 1500,
    });
    Audio.loopComplete();
    tickCombo();

    if (!kickbackAvailable) {
      kickbackAvailable = true;
      setKickbackLit(true);
    }
  }
}

let kickbackFiredThisFrame = false;

function handleKickback(ballBody) {
  if (!kickbackAvailable) return;
  kickbackAvailable = false;
  kickbackFiredThisFrame = true;
  setKickbackLit(false);
  Audio.kickbackFire();

  Matter.Body.setVelocity(ballBody, { x: 2, y: -14 });

  addScore(0, KICKBACK_X, KICKBACK_Y - 25, {
    text: 'SAVED!',
    color: 'rgba(0, 230, 118, 1)',
    big: true,
    duration: 1000,
  });
}

function handleDrain() {
  if (state !== STATES.PLAYING) return;
  if (loopAnimating) return;
  if (balls.length > 0) return;

  setState(STATES.DRAIN);
  Audio.drain();
  clearTrail();
  ballsLeft--;
  updateHUD();

  setTimeout(() => {
    if (ballsLeft > 0) prepareBall();
    else endGame();
  }, 1000);
}

function checkTunnelStuck() {
  if (state !== STATES.PLAYING) return;
  if (loopAnimating) return;

  for (const b of balls) {
    if (b.position.x > LANE_INNER_X - 15 && b.position.y > 250) {
      const speed = Matter.Vector.magnitude(b.velocity);
      if (speed < 0.5) {
        if (!b._tunnelStuck) b._tunnelStuck = 0;
        b._tunnelStuck++;
        if (b._tunnelStuck > TUNNEL_STUCK_FRAMES) {
          removeSingleBall(b);
          if (balls.length === 0) {
            prepareBall();
          }
          return;
        }
      } else {
        b._tunnelStuck = 0;
      }
    } else {
      if (b._tunnelStuck) b._tunnelStuck = 0;
    }
  }
}

function endGame() {
  Audio.gameOver();
  let isNewHigh = false;
  if (score > highScore) {
    highScore = score;
    localStorage.setItem('pinball_highscore', String(highScore));
    isNewHigh = true;
  }
  els.finalScore.textContent = score.toLocaleString();
  els.newHighScore.classList.toggle('hidden', !isNewHigh);
  els.menuHighScore.textContent = highScore.toLocaleString();
  updateHUD();
  setState(STATES.GAMEOVER);
}

function handleCollision(event) {
  kickbackFiredThisFrame = false;
  for (const pair of event.pairs) {
    const labels = [pair.bodyA.label, pair.bodyB.label];

    if (labels.includes('dispenser') && labels.includes('ball')) {
      const hitBall = pair.bodyA.label === 'ball' ? pair.bodyA : pair.bodyB;
      handleDispenserHit(hitBall);
      continue;
    }

    if (labels.includes('ramp_entry') && labels.includes('ball')) {
      const hitBall = pair.bodyA.label === 'ball' ? pair.bodyA : pair.bodyB;
      handleRampEntry(hitBall);
      continue;
    }

    if (labels.includes('ramp_exit') && labels.includes('ball')) {
      handleRampExit();
      continue;
    }

    if (labels.includes('kickback') && labels.includes('ball')) {
      const hitBall = pair.bodyA.label === 'ball' ? pair.bodyA : pair.bodyB;
      handleKickback(hitBall);
      continue;
    }

    if (labels.includes('spinner') && labels.includes('ball')) {
      tickCombo();
      continue;
    }

    const bumperBody = applyBumperForce(pair);
    if (bumperBody) {
      addScore(bumperBody.scoreValue, bumperBody.position.x, bumperBody.position.y - bumperBody.bumperRadius - 10);
      Audio.bumperHit(bumperBody.scoreValue);
      tickCombo();
      continue;
    }

    if (labels.includes('slingshot') && labels.includes('ball')) {
      addScore(100, pair.bodyA.position.x, pair.bodyA.position.y - 20);
      Audio.slingshotHit();
      tickCombo();
      continue;
    }

    const targetBody = [pair.bodyA, pair.bodyB].find(b => b.label.startsWith('target'));
    if (targetBody && labels.includes('ball')) {
      targetBody.hitTime = Date.now();
      addScore(targetBody.scoreValue, targetBody.position.x, targetBody.position.y - 20);
      Audio.targetHit();
      tickCombo();
      continue;
    }

    if (labels.includes('drain') && labels.includes('ball')) {
      if (kickbackFiredThisFrame) continue;
      const drainedBall = pair.bodyA.label === 'ball' ? pair.bodyA : pair.bodyB;
      removeSingleBall(drainedBall);
      handleDrain();
    }
  }
}

function updateSpinnerScoring() {
  const st = getState();
  if (!st.spinner) return;
  const angle = st.spinner.angle;
  if (lastSpinnerAngle === 0) { lastSpinnerAngle = angle; return; }

  let delta = Math.abs(angle - lastSpinnerAngle);
  if (delta > Math.PI) delta = 2 * Math.PI - delta;
  lastSpinnerAngle = angle;

  if (Math.abs(st.spinner.angularVelocity) < 0.01) return;

  spinnerRotation += delta;
  while (spinnerRotation >= Math.PI) {
    spinnerRotation -= Math.PI;
    addScore(SPINNER_SCORE_PER_HALF, SPINNER_X, SPINNER_Y - 20);
    Audio.spinnerTick();
  }
}

function gameLoop(timestamp) {
  requestAnimationFrame(gameLoop);
  if (paused) return;

  const delta = lastTime ? Math.min(timestamp - lastTime, 32) : 16.67;
  lastTime = timestamp;

  if (state === STATES.PLAYING || state === STATES.READY || state === STATES.CHARGING) {
    const result = step(delta);
    if (result === 'drain' && state === STATES.PLAYING) {
      handleDrain();
    }
  }

  if (state === STATES.CHARGING) {
    setChargePower(getChargePower());
  }

  if (state === STATES.PLAYING) {
    updateSpinnerScoring();
    updateLoopAnimation();
    checkTunnelStuck();

    if (orbitActive && Date.now() - orbitStartTime > ORBIT_TIMEOUT) {
      orbitActive = false;
    }
  }

  if (multiplier > 1 && Date.now() - multiplierTimer > 8000) {
    multiplier = Math.max(1, multiplier - 0.01);
  }

  render();
}

function handleVisibility() {
  document.addEventListener('visibilitychange', () => {
    paused = document.hidden;
    if (!document.hidden) lastTime = 0;
  });
}

function handleLandscape() {
  function check() {
    const isLandscape = window.innerWidth > window.innerHeight && window.innerHeight < 500;
    els.landscapeWarning.classList.toggle('hidden', !isLandscape);
    paused = isLandscape;
  }
  window.addEventListener('resize', check);
  check();
}

function populateThemeSelector() {
  const themes = getThemeList();
  const current = getCurrentTheme();
  els.themeOptions.innerHTML = '';
  themes.forEach(t => {
    const btn = document.createElement('button');
    btn.className = 'theme-btn' + (t.id === current ? ' selected' : '');
    btn.dataset.theme = t.id;
    btn.innerHTML = `<span class="theme-preview" style="background: ${t.preview}"></span><span class="theme-name">${t.name}</span>`;
    btn.addEventListener('click', () => selectTheme(t.id));
    els.themeOptions.appendChild(btn);
  });
}

function selectTheme(id) {
  setTheme(id);
  localStorage.setItem('pinball_theme', id);
  els.themeOptions.querySelectorAll('.theme-btn').forEach(btn => {
    btn.classList.toggle('selected', btn.dataset.theme === id);
  });
}

function init() {
  cacheDom();
  const savedTheme = localStorage.getItem('pinball_theme') || 'neon';
  setTheme(savedTheme);

  const physics = initPhysics();
  initRenderer();

  Matter.Events.on(physics.engine, 'collisionStart', handleCollision);

  initInput({
    onFlipperChange: handleFlipperChange,
    onLaunchStart: handleLaunchStart,
    onLaunchRelease: handleLaunchRelease,
  });

  els.menuHighScore.textContent = highScore.toLocaleString();
  els.highScoreValue.textContent = highScore.toLocaleString();

  populateThemeSelector();

  els.startBtn.addEventListener('click', () => { Audio.init(); startGame(); });
  els.replayBtn.addEventListener('click', () => { startGame(); });

  handleVisibility();
  handleLandscape();
  setState(STATES.MENU);
  requestAnimationFrame(gameLoop);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
