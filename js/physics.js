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
let drainSensor, dispenserSensor;
let spinner;
let rampEntry, rampExit, kickbackSensor;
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
const SPINNER_X = PF_CENTER;
const SPINNER_Y = 120;
const KICKBACK_X = 80;
const KICKBACK_Y = 650;
const LOOP_X = PF_CENTER;
const LOOP_Y = 430;
const LOOP_R = 55;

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
  //w.push(Bodies.rectangle(130, 36, 150, 10, wallOpts({ chamfer: { radius: 5 }, angle: 0.08, restitution: 0.8 })));
  //w.push(Bodies.rectangle(48, 95, 8, 90, wallOpts({ angle: 0.22, chamfer: { radius: 4 } })));
  w.push(Bodies.rectangle(40, 130, 50, 8, wallOpts({ angle: 0.45, chamfer: { radius: 4 }, restitution: 0.7 })));
  w.push(fillet(56, 144, 10));
  // Left inner wall: seals the entire channel between left boundary and left rails
  w.push(Bodies.rectangle(14, 245, 8, 410, wallOpts({ chamfer: { radius: 4 } })));

  // Left side rails
  w.push(Bodies.rectangle(60, 400, 8, 110, wallOpts({ angle: 0, chamfer: { radius: 4 } })));
  //w.push(fillet(40, 278, 10));
 // w.push(Bodies.rectangle(38, 380, 8, 120, wallOpts({ angle: 0.08, chamfer: { radius: 4 } })));
  //w.push(fillet(34, 445, 12));
  // Left guide: bridges gap between left rail fillet and left slingshot
  //w.push(Bodies.rectangle(50, 472, 8, 48, wallOpts({ angle: 0.38, chamfer: { radius: 4 } })));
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
  const fw = 72, fh = 14, fy = 640;
  const opts = {
    density: 0.02, restitution: 0.5, friction: 0.05, frictionStatic: 0.05,
    chamfer: { radius: 7 },
    collisionFilter: { category: CATEGORY.FLIPPER }, label: 'flipper',
  };
  leftFlipper = Bodies.rectangle(140, fy, fw, fh, { ...opts, label: 'leftFlipper' });
  leftFlipperConstraint = Constraint.create({
    pointA: { x: 108, y: fy }, bodyB: leftFlipper,
    pointB: { x: -fw / 2 + 10, y: 0 }, stiffness: 0.9, length: 0,
  });
  rightFlipper = Bodies.rectangle(210, fy, fw, fh, { ...opts, label: 'rightFlipper' });
  rightFlipperConstraint = Constraint.create({
    pointA: { x: 242, y: fy }, bodyB: rightFlipper,
    pointB: { x: fw / 2 - 10, y: 0 }, stiffness: 0.9, length: 0,
  });
  Composite.add(world, [leftFlipper, rightFlipper, leftFlipperConstraint, rightFlipperConstraint]);
}

function createBumpers() {
  bumpers = [];
  [
    { x: PF_CENTER, y: 195, r: 26 },
    { x: PF_CENTER - 50, y: 270, r: 24 },
    { x: PF_CENTER + 50, y: 270, r: 24 },
    { x: PF_CENTER - 35, y: 340, r: 20 },
    { x: PF_CENTER + 35, y: 350, r: 20 },
  ].forEach((pos, i) => {
    const b = Bodies.circle(pos.x, pos.y, pos.r, {
      isStatic: true, restitution: 1.5, friction: 0.01, frictionStatic: 0.02,
      label: `bumper_${i}`, collisionFilter: { category: CATEGORY.BUMPER },
    });
    b.bumperRadius = pos.r; b.hitTime = 0;
    b.scoreValue = pos.r >= 26 ? 500 : pos.r >= 24 ? 300 : 200;
    bumpers.push(b);
  });
  Composite.add(world, bumpers);
}

function createTargets() {
  const targets = [];
  const tO = { isStatic: true, isSensor: true, collisionFilter: { category: CATEGORY.SENSOR } };

  const lt = Bodies.rectangle(52, 410, 10, 36, { ...tO, label: 'target_left' });
  lt.scoreValue = 250; lt.hitTime = 0; targets.push(lt);
  const rt = Bodies.rectangle(316, 410, 10, 36, { ...tO, label: 'target_right' });
  rt.scoreValue = 250; rt.hitTime = 0; targets.push(rt);

  for (let i = 0; i < 3; i++) {
    const t = Bodies.rectangle(115 + i * 60, 90, 10, 26, { ...tO, label: `target_top_${i}` });
    t.scoreValue = 150; t.hitTime = 0; targets.push(t);
  }
  for (let i = 0; i < 4; i++) {
    const t = Bodies.rectangle(100 + i * 50, 140, 8, 20, { ...tO, label: `target_drop_${i}` });
    t.scoreValue = 200; t.hitTime = 0; targets.push(t);
  }

  Composite.add(world, targets);
  return targets;
}

function createDispenser() {
  dispenserSensor = Bodies.circle(DISPENSER_X, DISPENSER_Y, 22, {
    isStatic: true, restitution: 1.4, friction: 0.01, frictionStatic: 0.02,
    label: 'dispenser', collisionFilter: { category: CATEGORY.BUMPER },
  });
  dispenserSensor.hitTime = 0;
  Composite.add(world, dispenserSensor);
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

function createRampSensors() {
  const sO = { isStatic: true, isSensor: true, collisionFilter: { category: CATEGORY.SENSOR } };
  rampEntry = Bodies.rectangle(RAMP_ENTRY_X, RAMP_ENTRY_Y, 50, 26, { ...sO, label: 'ramp_entry' });
  rampExit = Bodies.rectangle(PF_CENTER, 50, 100, 20, { ...sO, label: 'ramp_exit' });
  Composite.add(world, [rampEntry, rampExit]);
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
      mask: CATEGORY.WALL | CATEGORY.FLIPPER | CATEGORY.BUMPER | CATEGORY.SENSOR,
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
    CATEGORY.WALL | CATEGORY.FLIPPER | CATEGORY.BUMPER | CATEGORY.SENSOR | CATEGORY.GATE;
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
        CATEGORY.WALL | CATEGORY.FLIPPER | CATEGORY.BUMPER | CATEGORY.SENSOR | CATEGORY.GATE;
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
  createBumpers();
  const targets = createTargets();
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
  DISPENSER_X, DISPENSER_Y, SPINNER_X, SPINNER_Y, KICKBACK_X, KICKBACK_Y,
  RAMP_ENTRY_X, RAMP_ENTRY_Y, LOOP_X, LOOP_Y, LOOP_R,
  initPhysics, createBall, launchBall, removeAllBalls, removeSingleBall, spawnExtraBall,
  activateFlipper, deactivateFlipper, applyBumperForce, step, bumpers, balls,
};

export function getState() {
  return { balls, leftFlipper, rightFlipper, bumpers, bodies, spinner };
}
