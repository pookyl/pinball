const { Engine, Bodies, Body, Composite, Constraint, Vector } = Matter;

const W = 400;
const H = 700;

const CATEGORY = {
  WALL: 0x0001,
  BALL: 0x0002,
  FLIPPER: 0x0004,
  BUMPER: 0x0008,
  SENSOR: 0x0010,
  GATE: 0x0020,
};

let engine, world;
let balls = [];
let leftFlipper, rightFlipper;
let leftFlipperConstraint, rightFlipperConstraint;
let bumpers = [];
let targets = [];
let drainSensor, dispenserSensor;
let spinner;
let rampEntry, rampExit, ramp2Entry, ramp2Exit, ramp3Entry, ramp3Exit, kickbackSensor;
let bodies = {};

const LANE_INNER_X = 338;
const LANE_CENTER_X = (LANE_INNER_X + 4 + W) / 2;
const LAUNCH_X = LANE_CENTER_X;
const LAUNCH_Y = H - 60;
const MIN_LAUNCH_SPEED = 22;
const MAX_LAUNCH_SPEED = 30;
const PF_CENTER = 175;
const DISPENSER_X = 280;
const DISPENSER_Y = 155;
const DISPENSER2_X = 75;
const DISPENSER2_Y = 175;
const SPINNER_X = PF_CENTER;
const SPINNER_Y = 120;
const KICKBACK_X = 175;
const KICKBACK_Y = 635;
const LOOP_X = PF_CENTER;
const LOOP_Y = 430;
const LOOP_R = 55;

const MAP_CONFIGS = {
  neon: {
    bumpers: [
      { x: PF_CENTER, y: 195, r: 26 },
      { x: PF_CENTER - 50, y: 270, r: 24 },
      { x: PF_CENTER + 50, y: 270, r: 24 },
      { x: PF_CENTER - 35, y: 340, r: 20 },
      { x: PF_CENTER + 35, y: 350, r: 20 },
    ],
    targets: [
      { x: 52, y: 410, w: 10, h: 36, label: 'target_left', score: 250 },
      { x: 316, y: 410, w: 10, h: 36, label: 'target_right', score: 250 },
      { x: 115, y: 90, w: 10, h: 26, label: 'target_top_0', score: 150 },
      { x: 175, y: 90, w: 10, h: 26, label: 'target_top_1', score: 150 },
      { x: 235, y: 90, w: 10, h: 26, label: 'target_top_2', score: 150 },
      { x: 100, y: 140, w: 8, h: 20, label: 'target_drop_0', score: 200 },
      { x: 150, y: 140, w: 8, h: 20, label: 'target_drop_1', score: 200 },
      { x: 200, y: 140, w: 8, h: 20, label: 'target_drop_2', score: 200 },
      { x: 250, y: 140, w: 8, h: 20, label: 'target_drop_3', score: 200 },
    ],
  },
  retro: {
    bumpers: [
      { x: PF_CENTER - 60, y: 210, r: 24 },
      { x: PF_CENTER + 60, y: 210, r: 24 },
      { x: PF_CENTER, y: 280, r: 28 },
      { x: PF_CENTER - 50, y: 355, r: 22 },
      { x: PF_CENTER + 50, y: 355, r: 22 },
    ],
    targets: [
      { x: 52, y: 370, w: 10, h: 36, label: 'target_left', score: 250 },
      { x: 316, y: 370, w: 10, h: 36, label: 'target_right', score: 250 },
      { x: 100, y: 90, w: 10, h: 26, label: 'target_top_0', score: 200 },
      { x: 160, y: 90, w: 10, h: 26, label: 'target_top_1', score: 200 },
      { x: 220, y: 90, w: 10, h: 26, label: 'target_top_2', score: 200 },
      { x: 130, y: 145, w: 8, h: 20, label: 'target_drop_0', score: 150 },
      { x: 175, y: 145, w: 8, h: 20, label: 'target_drop_1', score: 150 },
      { x: 220, y: 145, w: 8, h: 20, label: 'target_drop_2', score: 150 },
    ],
  },
  cyber: {
    bumpers: [
      { x: PF_CENTER, y: 190, r: 22 },
      { x: PF_CENTER - 55, y: 250, r: 20 },
      { x: PF_CENTER + 55, y: 250, r: 20 },
      { x: PF_CENTER, y: 310, r: 22 },
      { x: PF_CENTER - 35, y: 370, r: 18 },
      { x: PF_CENTER + 35, y: 370, r: 18 },
    ],
    targets: [
      { x: 52, y: 400, w: 10, h: 36, label: 'target_left', score: 300 },
      { x: 316, y: 400, w: 10, h: 36, label: 'target_right', score: 300 },
      { x: 52, y: 310, w: 10, h: 26, label: 'target_left_2', score: 200 },
      { x: 316, y: 310, w: 10, h: 26, label: 'target_right_2', score: 200 },
      { x: 130, y: 90, w: 10, h: 26, label: 'target_top_0', score: 150 },
      { x: 220, y: 90, w: 10, h: 26, label: 'target_top_1', score: 150 },
      { x: 115, y: 140, w: 8, h: 20, label: 'target_drop_0', score: 200 },
      { x: 175, y: 140, w: 8, h: 20, label: 'target_drop_1', score: 200 },
      { x: 235, y: 140, w: 8, h: 20, label: 'target_drop_2', score: 200 },
    ],
  },
  inferno: {
    bumpers: [
      { x: PF_CENTER, y: 195, r: 28 },
      { x: PF_CENTER - 60, y: 275, r: 24 },
      { x: PF_CENTER + 60, y: 275, r: 24 },
      { x: PF_CENTER, y: 340, r: 20 },
    ],
    targets: [
      { x: 52, y: 420, w: 10, h: 36, label: 'target_left', score: 250 },
      { x: 316, y: 420, w: 10, h: 36, label: 'target_right', score: 250 },
      { x: 100, y: 85, w: 10, h: 26, label: 'target_top_0', score: 200 },
      { x: 160, y: 85, w: 10, h: 26, label: 'target_top_1', score: 200 },
      { x: 220, y: 85, w: 10, h: 26, label: 'target_top_2', score: 200 },
      { x: 85, y: 190, w: 8, h: 20, label: 'target_drop_0', score: 300 },
      { x: 175, y: 155, w: 8, h: 20, label: 'target_drop_1', score: 300 },
      { x: 265, y: 190, w: 8, h: 20, label: 'target_drop_2', score: 300 },
    ],
  },
  ocean: {
    bumpers: [
      { x: PF_CENTER - 60, y: 200, r: 24 },
      { x: PF_CENTER + 65, y: 230, r: 24 },
      { x: PF_CENTER, y: 295, r: 26 },
      { x: PF_CENTER - 60, y: 365, r: 18 },
      { x: PF_CENTER + 55, y: 355, r: 18 },
    ],
    targets: [
      { x: 52, y: 390, w: 10, h: 36, label: 'target_left', score: 250 },
      { x: 316, y: 430, w: 10, h: 36, label: 'target_right', score: 250 },
      { x: 120, y: 90, w: 10, h: 26, label: 'target_top_0', score: 150 },
      { x: 190, y: 85, w: 10, h: 26, label: 'target_top_1', score: 150 },
      { x: 260, y: 90, w: 10, h: 26, label: 'target_top_2', score: 150 },
      { x: 90, y: 145, w: 8, h: 20, label: 'target_drop_0', score: 200 },
      { x: 155, y: 140, w: 8, h: 20, label: 'target_drop_1', score: 200 },
      { x: 220, y: 145, w: 8, h: 20, label: 'target_drop_2', score: 200 },
    ],
  },
};

function createEngine() {
  engine = Engine.create({ gravity: { x: 0, y: 0.8 } });
  world = engine.world;
  return engine;
}

function wallOpts(extra = {}) {
  return {
    isStatic: true, restitution: 0.5, friction: 0.02, frictionStatic: 0.05,
    collisionFilter: { category: CATEGORY.WALL },
    ...extra,
  };
}

function fillet(x, y, r, rest) {
  return Bodies.circle(x, y, r, wallOpts({ restitution: rest || 0.6 }));
}

function createWalls() {
  const th = 20;
  const w = [];

  w.push(Bodies.rectangle(W / 2, -th / 2, W + th * 2, th, wallOpts()));
  w.push(Bodies.rectangle(W / 2, H + th / 2 + 40, W + th * 2, th, wallOpts()));
  w.push(Bodies.rectangle(-th / 2, H / 2, th, H + th * 2, wallOpts()));
  w.push(Bodies.rectangle(W + th / 2, H / 2, th, H + th * 2, wallOpts()));

  w.push(fillet(12, 12, 18, 0.7));
  w.push(fillet(LANE_INNER_X - 6, 14, 14, 0.7));
  w.push(fillet(12, H - 12, 16, 0.7));

  // Launcher tunnel
  w.push(Bodies.rectangle(LANE_INNER_X, 395, 8, 590, wallOpts({ chamfer: { radius: 4 } })));
  w.push(Bodies.rectangle(LANE_INNER_X, 78, 8, 24, wallOpts({
    collisionFilter: { category: CATEGORY.GATE }, label: 'lane_gate',
  })));
  w.push(Bodies.rectangle(378, 48, 60, 10, wallOpts({ angle: Math.PI / 4, restitution: 0.8 })));

  // Top area -- arch lowered so gap to top wall > ball diameter (was 23px, now 31px)
  w.push(Bodies.rectangle(140, 36, 80, 10, wallOpts({ chamfer: { radius: 5 }, angle: -0.47, restitution: 0.8 })));
  //w.push(Bodies.rectangle(48, 95, 8, 90, wallOpts({ angle: 0.22, chamfer: { radius: 4 } })));
  w.push(Bodies.rectangle(40, 130, 50, 8, wallOpts({ angle: 0.45, chamfer: { radius: 4 }, restitution: 0.7 })));
  w.push(fillet(56, 144, 10));
  // Left inner wall: seals the entire channel between left boundary and left rails
  w.push(Bodies.rectangle(14, 245, 8, 410, wallOpts({ chamfer: { radius: 4 } })));

  // Left side rails
  w.push(Bodies.rectangle(60, 400, 8, 110, wallOpts({ angle: 0, chamfer: { radius: 4 } })));
  //w.push(fillet(40, 278, 10));
  //w.push(Bodies.rectangle(38, 380, 8, 120, wallOpts({ angle: 0.08, chamfer: { radius: 4 } })));
  //w.push(fillet(34, 445, 12));
  // Left guide: bridges gap between left rail fillet and left slingshot
  w.push(Bodies.rectangle(50, 472, 8, 48, wallOpts({ angle: 0.38, chamfer: { radius: 4 } })));
  w.push(fillet(60, 494, 6));

  // Right side rails -- angled steeply inward, gap to tunnel wall always > ball diameter
  w.push(Bodies.rectangle(290, 355, 8, 140, wallOpts({ angle: -0.12, chamfer: { radius: 4 } })));
  w.push(fillet(280, 430, 10));
  w.push(Bodies.rectangle(282, 470, 8, 55, wallOpts({ angle: -0.10, chamfer: { radius: 4 } })));
  w.push(fillet(278, 500, 8));

  // Slingshots
  w.push(...createSlingshot(72, 540, true));
  w.push(...createSlingshot(274, 540, false));

  // Drain funnel
  w.push(Bodies.rectangle(40, 598, 60, 8, wallOpts({ angle: 0.55, chamfer: { radius: 4 } })));
  w.push(Bodies.rectangle(302, 600, 80, 8, wallOpts({ angle: -0.55, chamfer: { radius: 4 } })));
  w.push(fillet(6, 580, 16, 0.7));
  w.push(fillet(330, 600, 18, 0.7));
  // Right-bottom guide -- catches ball between drain funnel and tunnel wall
  w.push(Bodies.rectangle(322, 648, 8, 50, wallOpts({ angle: -0.45, chamfer: { radius: 4 } })));
  w.push(fillet(326, 676, 14, 0.7));

  Composite.add(world, w);
  return w;
}

function createSlingshot(cx, cy, isLeft) {
  const parts = [];
  const sign = isLeft ? 1 : -1;
  const angle = sign * 0.35;
  parts.push(Bodies.polygon(cx, cy, 3, 30, {
    isStatic: true, restitution: 1.5, friction: 0.01, frictionStatic: 0.02, angle,
    label: 'slingshot', collisionFilter: { category: CATEGORY.WALL }, chamfer: { radius: 6 },
  }));
  parts.push(Bodies.rectangle(cx - sign * 12, cy - 28, 8, 36,
    wallOpts({ angle: angle * 0.7, chamfer: { radius: 4 } })));
  parts.push(Bodies.rectangle(cx - sign * 10, cy + 20, 8, 26,
    wallOpts({ angle: -angle * 0.4, chamfer: { radius: 4 } })));
  parts.push(fillet(cx - sign * 4, cy - 44, 8, 0.7));
  return parts;
}

function createFlippers() {
  const fw = 115, fh = 14, fy = 618;
  const opts = {
    density: 0.02, restitution: 0.5, friction: 0.05, frictionStatic: 0.05,
    chamfer: { radius: 7 },
    collisionFilter: { category: CATEGORY.FLIPPER, mask: CATEGORY.BALL }, label: 'flipper',
  };
  leftFlipper = Bodies.rectangle(97.5, fy, fw, fh, { ...opts, label: 'leftFlipper' });
  leftFlipperConstraint = Constraint.create({
    pointA: { x: 50, y: fy }, bodyB: leftFlipper,
    pointB: { x: -fw / 2 + 10, y: 0 }, stiffness: 0.9, length: 0,
  });
  rightFlipper = Bodies.rectangle(252.5, fy, fw, fh, { ...opts, label: 'rightFlipper' });
  rightFlipperConstraint = Constraint.create({
    pointA: { x: 300, y: fy }, bodyB: rightFlipper,
    pointB: { x: fw / 2 - 10, y: 0 }, stiffness: 0.9, length: 0,
  });
  Composite.add(world, [leftFlipper, rightFlipper, leftFlipperConstraint, rightFlipperConstraint]);
}

function setMapLayout(themeId) {
  const config = MAP_CONFIGS[themeId] || MAP_CONFIGS.neon;

  bumpers.forEach(b => Composite.remove(world, b));
  bumpers.length = 0;
  targets.forEach(t => Composite.remove(world, t));
  targets.length = 0;

  config.bumpers.forEach((pos, i) => {
    const b = Bodies.circle(pos.x, pos.y, pos.r, {
      isStatic: true, restitution: 1.5, friction: 0.01, frictionStatic: 0.02,
      label: `bumper_${i}`, collisionFilter: { category: CATEGORY.BUMPER },
    });
    b.bumperRadius = pos.r;
    b.hitTime = 0;
    b.scoreValue = pos.r >= 26 ? 500 : pos.r >= 24 ? 300 : 200;
    bumpers.push(b);
  });
  Composite.add(world, bumpers);

  const tO = { isStatic: true, isSensor: true, collisionFilter: { category: CATEGORY.SENSOR } };
  config.targets.forEach(def => {
    const t = Bodies.rectangle(def.x, def.y, def.w, def.h, { ...tO, label: def.label });
    t.scoreValue = def.score;
    t.hitTime = 0;
    targets.push(t);
  });
  Composite.add(world, targets);
}

function createDispenser() {
  dispenserSensor = Bodies.circle(DISPENSER_X, DISPENSER_Y, 22, {
    isStatic: true, restitution: 1.4, friction: 0.01, frictionStatic: 0.02,
    label: 'dispenser', collisionFilter: { category: CATEGORY.BUMPER },
  });
  dispenserSensor.hitTime = 0;

  const dispenserSensor2 = Bodies.circle(DISPENSER2_X, DISPENSER2_Y, 22, {
    isStatic: true, restitution: 1.4, friction: 0.01, frictionStatic: 0.02,
    label: 'dispenser', collisionFilter: { category: CATEGORY.BUMPER },
  });
  dispenserSensor2.hitTime = 0;

  Composite.add(world, [dispenserSensor, dispenserSensor2]);
}

function createSpinner() {
  spinner = Bodies.rectangle(SPINNER_X, SPINNER_Y, 48, 6, {
    density: 0.0002, restitution: 0.2, friction: 0.001, frictionStatic: 0.01,
    frictionAir: 0.008, label: 'spinner', chamfer: { radius: 3 },
    collisionFilter: { category: CATEGORY.WALL, mask: CATEGORY.BALL },
  });
  const pin = Constraint.create({
    pointA: { x: SPINNER_X, y: SPINNER_Y },
    bodyB: spinner, pointB: { x: 0, y: 0 },
    stiffness: 1, length: 0,
  });
  Composite.add(world, [spinner, pin]);
}

const RAMP_ENTRY_X = 220;
const RAMP_ENTRY_Y = 485;
const RAMP2_ENTRY_X = 95;
const RAMP2_ENTRY_Y = 480;
const RAMP3_ENTRY_X = 258;
const RAMP3_ENTRY_Y = 445;

function createRampSensors() {
  const sO = { isStatic: true, isSensor: true, collisionFilter: { category: CATEGORY.SENSOR } };
  rampEntry = Bodies.rectangle(RAMP_ENTRY_X, RAMP_ENTRY_Y, 50, 26, { ...sO, label: 'ramp_entry' });
  rampExit = Bodies.rectangle(PF_CENTER, 50, 200, 20, { ...sO, label: 'ramp_exit' });
  ramp2Entry = Bodies.rectangle(RAMP2_ENTRY_X, RAMP2_ENTRY_Y, 45, 24, { ...sO, label: 'ramp2_entry' });
  ramp3Entry = Bodies.rectangle(RAMP3_ENTRY_X, RAMP3_ENTRY_Y, 45, 24, { ...sO, label: 'ramp3_entry' });
  Composite.add(world, [rampEntry, rampExit, ramp2Entry, ramp3Entry]);
}

function createKickback() {
  kickbackSensor = Bodies.rectangle(KICKBACK_X, KICKBACK_Y, 36, 20, {
    isStatic: true, isSensor: true, label: 'kickback',
    collisionFilter: { category: CATEGORY.SENSOR },
  });
  Composite.add(world, kickbackSensor);
}

function createDrain() {
  drainSensor = Bodies.rectangle(PF_CENTER, H - 10, 350, 20, {
    isStatic: true, isSensor: true, label: 'drain',
    collisionFilter: { category: CATEGORY.SENSOR },
  });
  Composite.add(world, drainSensor);
}

function makeBallBody(x, y) {
  const b = Bodies.circle(x, y, 12, {
    restitution: 0.65, friction: 0.01, frictionStatic: 0.05, frictionAir: 0.001,
    density: 0.001, label: 'ball',
    collisionFilter: {
      category: CATEGORY.BALL,
      mask: CATEGORY.WALL | CATEGORY.FLIPPER | CATEGORY.BUMPER | CATEGORY.SENSOR | CATEGORY.BALL,
    },
  });
  b._exitedLane = false;
  return b;
}

function createBall(x, y) {
  removeAllBalls();
  const b = makeBallBody(x || LAUNCH_X, y || LAUNCH_Y);
  Composite.add(world, b);
  balls.push(b);
  return b;
}

function spawnExtraBall(x, y, vx, vy) {
  const b = makeBallBody(x, y);
  b._exitedLane = true;
  b.collisionFilter.mask =
    CATEGORY.WALL | CATEGORY.FLIPPER | CATEGORY.BUMPER | CATEGORY.SENSOR | CATEGORY.GATE | CATEGORY.BALL;
  Composite.add(world, b);
  balls.push(b);
  Body.setVelocity(b, { x: vx || 0, y: vy || -6 });
  return b;
}

function launchBall(power) {
  removeAllBalls();
  createBall(LAUNCH_X, LAUNCH_Y);
  const p = Math.max(0, Math.min(1, power));
  Body.setVelocity(balls[0], { x: 0, y: -(MIN_LAUNCH_SPEED + (MAX_LAUNCH_SPEED - MIN_LAUNCH_SPEED) * p) });
}

function activateFlipper(side) {
  Body.setAngularVelocity(side === 'left' ? leftFlipper : rightFlipper, side === 'left' ? -0.25 : 0.25);
}
function deactivateFlipper(side) {
  Body.setAngularVelocity(side === 'left' ? leftFlipper : rightFlipper, side === 'left' ? 0.15 : -0.15);
}

function clampFlippers() {
  const max = 0.5;
  if (leftFlipper.angle < -max) { Body.setAngle(leftFlipper, -max); Body.setAngularVelocity(leftFlipper, 0); }
  if (leftFlipper.angle > max * 0.6) { Body.setAngle(leftFlipper, max * 0.6); Body.setAngularVelocity(leftFlipper, 0); }
  if (rightFlipper.angle > max) { Body.setAngle(rightFlipper, max); Body.setAngularVelocity(rightFlipper, 0); }
  if (rightFlipper.angle < -max * 0.6) { Body.setAngle(rightFlipper, -max * 0.6); Body.setAngularVelocity(rightFlipper, 0); }
}

function applyBumperForce(pair) {
  const bumper = pair.bodyA.label.startsWith('bumper') ? pair.bodyA
    : pair.bodyB.label.startsWith('bumper') ? pair.bodyB : null;
  const ballBody = pair.bodyA.label === 'ball' ? pair.bodyA
    : pair.bodyB.label === 'ball' ? pair.bodyB : null;
  if (!bumper || !ballBody) return null;
  const dir = Vector.normalise(Vector.sub(ballBody.position, bumper.position));
  Body.applyForce(ballBody, ballBody.position, { x: dir.x * 0.008, y: dir.y * 0.008 });
  bumper.hitTime = Date.now();
  return bumper;
}

function removeSingleBall(ballBody) {
  const idx = balls.indexOf(ballBody);
  if (idx >= 0) { Composite.remove(world, ballBody); balls.splice(idx, 1); }
}

function removeAllBalls() {
  balls.forEach(b => Composite.remove(world, b));
  balls = [];
}

function step(delta) {
  engine.gravity.x = 0.015 * Math.sin(Date.now() * 0.0003);
  Engine.update(engine, delta);
  clampFlippers();

  const drained = [];
  for (const b of balls) {
    const bx = b.position.x, by = b.position.y;
    if (!b._exitedLane && bx < LANE_INNER_X - 20) {
      b._exitedLane = true;
      b.collisionFilter.mask =
        CATEGORY.WALL | CATEGORY.FLIPPER | CATEGORY.BUMPER | CATEGORY.SENSOR | CATEGORY.GATE | CATEGORY.BALL;
    }
    const speed = Vector.magnitude(b.velocity);
    const inLane = bx > LANE_INNER_X - 20;
    if (speed > (inLane ? 35 : 20)) {
      Body.setVelocity(b, Vector.mult(Vector.normalise(b.velocity), inLane ? 35 : 20));
    }
    if (by > H + 50 || bx < -50 || bx > W + 50) drained.push(b);
  }
  drained.forEach(b => removeSingleBall(b));
  return drained.length > 0 ? 'drain' : null;
}

function initPhysics() {
  createEngine();
  const walls = createWalls();
  createFlippers();
  setMapLayout('neon');
  createDispenser();
  createSpinner();
  createRampSensors();
  createKickback();
  createDrain();
  bodies = { walls, bumpers, targets, leftFlipper, rightFlipper, drainSensor, dispenserSensor };
  return { engine, world, bodies };
}

export {
  W, H, CATEGORY, LANE_INNER_X, LAUNCH_X, LAUNCH_Y, PF_CENTER,
  DISPENSER_X, DISPENSER_Y, DISPENSER2_X, DISPENSER2_Y, SPINNER_X, SPINNER_Y, KICKBACK_X, KICKBACK_Y,
  RAMP_ENTRY_X, RAMP_ENTRY_Y, RAMP2_ENTRY_X, RAMP2_ENTRY_Y, RAMP3_ENTRY_X, RAMP3_ENTRY_Y,
  LOOP_X, LOOP_Y, LOOP_R,
  initPhysics, setMapLayout, createBall, launchBall, removeAllBalls, removeSingleBall, spawnExtraBall,
  activateFlipper, deactivateFlipper, applyBumperForce, step, bumpers, balls,
};

export function getState() {
  return { balls, leftFlipper, rightFlipper, bumpers, bodies, spinner };
}
