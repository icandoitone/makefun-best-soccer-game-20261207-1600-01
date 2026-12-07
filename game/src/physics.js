// physics.js — the ball and the bodies: how the ball rolls, bounces, chips
// into the air, and how feet meet it. No decisions live here, only motion.

import { PITCH, TUNING } from './config.js';

export function makeBall() {
  return {
    x: PITCH.width / 2,
    y: PITCH.height / 2,
    vx: 0,
    vy: 0,
    z: 0, // height above the grass, for chips and driven shots
    vz: 0,
    radius: 9,
    held: 0, // seconds the current owner has had the ball
    lastTouch: -1, // team id that last touched it
    owner: null, // player currently dribbling it, or null when loose
  };
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

// One physics step. `dt` is seconds. Returns 'goal-left' / 'goal-right'
// when the ball crosses a goal line inside the mouth, else null.
export function stepBall(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const drag = Math.max(0, 1 - TUNING.ballFriction * dt);
  ball.vx *= drag;
  ball.vy *= drag;
  const speed = ballSpeed(ball);
  if (speed > TUNING.ballMaxSpeed) {
    ball.vx = (ball.vx / speed) * TUNING.ballMaxSpeed;
    ball.vy = (ball.vy / speed) * TUNING.ballMaxSpeed;
  }
  // The chip arc: gravity pulls the ball back to the grass.
  if (ball.z > 0 || ball.vz !== 0) {
    ball.z += ball.vz * dt;
    ball.vz -= 520 * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
      ball.vx *= 0.55; // a bouncing ball loses pace on landing
      ball.vy *= 0.55;
    }
  }
  return checkWalls(ball);
}

function checkWalls(ball) {
  const r = ball.radius;
  const top = PITCH.margin;
  const bottom = PITCH.margin + PITCH.height;
  const left = PITCH.margin;
  const right = PITCH.margin + PITCH.width;
  const mouthTop = PITCH.margin + (PITCH.height - PITCH.goalMouth) / 2;
  const mouthBottom = mouthTop + PITCH.goalMouth;
  const inMouth = ball.y > mouthTop && ball.y < mouthBottom;

  if (ball.y < top + r) { ball.y = top + r; ball.vy = Math.abs(ball.vy) * 0.6; }
  if (ball.y > bottom - r) { ball.y = bottom - r; ball.vy = -Math.abs(ball.vy) * 0.6; }

  // A ball in the air sails over the line; only a grounded ball is a goal.
  if (ball.z < 26) {
    if (ball.x < left - r) {
      if (inMouth) return 'goal-left';
      ball.x = left - r;
      ball.vx = Math.abs(ball.vx) * 0.55;
    }
    if (ball.x > right + r) {
      if (inMouth) return 'goal-right';
      ball.x = right + r;
      ball.vx = -Math.abs(ball.vx) * 0.55;
    }
  } else {
    // High balls still stop at the net, just further out.
    if (ball.x < left - PITCH.goalDepth) { ball.x = left - PITCH.goalDepth; ball.vx = Math.abs(ball.vx) * 0.3; }
    if (ball.x > right + PITCH.goalDepth) { ball.x = right + PITCH.goalDepth; ball.vx = -Math.abs(ball.vx) * 0.3; }
  }
  return null;
}

// Kick the ball in a direction. `power` is a speed in px/s; `lift` adds a
// chip so a driven shot rises off the grass and dips into the net.
export function kickBall(ball, angle, power, lift, teamId) {
  ball.vx = Math.cos(angle) * power;
  ball.vy = Math.sin(angle) * power;
  ball.vz = lift;
  ball.owner = null;
  ball.held = 0;
  ball.lastTouch = teamId;
}

// A player dribbling: the ball is glued a step ahead of their feet.
export function glueBallToPlayer(ball, player, dt) {
  const angle = player.face;
  ball.x = player.x + Math.cos(angle) * 20;
  ball.y = player.y + Math.sin(angle) * 20;
  ball.vx = player.vx * 0.9;
  ball.vy = player.vy * 0.9;
  ball.z = Math.max(0, ball.z - 300 * dt);
  ball.owner = player;
  ball.held += dt;
}

export function makePlayer(teamId, index, role, x, y) {
  return {
    team: teamId,
    index,
    role,
    number: index + 1,
    x,
    y,
    vx: 0,
    vy: 0,
    face: teamId === 0 ? 0 : Math.PI, // home faces right, away faces left
    stamina: 100,
    tackleTimer: 0,
    speedBoost: 0, // seconds of extra pace after a clean tackle
    homeX: x,
    homeY: y,
  };
}

// Move a player by a unit direction, honouring stamina and sprinting.
export function stepPlayer(player, dir, sprinting, dt) {
  let speed = TUNING.walkSpeed;
  if (sprinting && player.stamina > 0) {
    speed *= TUNING.sprintMultiplier;
    player.stamina = Math.max(0, player.stamina - TUNING.staminaDrain * dt);
  } else {
    player.stamina = Math.min(100, player.stamina + TUNING.staminaRegen * dt);
    if (player.stamina <= 0.5) speed *= TUNING.exhaustedSpeed;
  }
  if (player.speedBoost > 0) {
    speed *= 1.25;
    player.speedBoost -= dt;
  }
  if (player.tackleTimer > 0) player.tackleTimer -= dt;
  player.vx = dir.x * speed;
  player.vy = dir.y * speed;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  if (dir.x !== 0 || dir.y !== 0) player.face = Math.atan2(dir.y, dir.x);
  // Players stay inside the pitch plus the goal apron.
  const left = PITCH.margin - 14;
  const right = PITCH.margin + PITCH.width + 14;
  const top = PITCH.margin - 14;
  const bottom = PITCH.margin + PITCH.height + 14;
  player.x = Math.min(right, Math.max(left, player.x));
  player.y = Math.min(bottom, Math.max(top, player.y));
}

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// A defender's lunge at the ball carrier: close, in front, off cooldown.
export function tryTackle(defender, ball) {
  if (defender.tackleTimer > 0 || !ball.owner || ball.owner.team === defender.team) return false;
  // A fresh touch is protected for a beat, so a kickoff is never lost
  // before the carrier has had a chance to move.
  if (ball.held < 0.8) return false;
  if (distance(defender, ball) > TUNING.tackleRange) return false;
  defender.tackleTimer = TUNING.tackleCooldown;
  const carrier = ball.owner;
  // A tackle from the front or side usually wins it; from behind, rarely.
  const toCarrier = Math.atan2(carrier.y - defender.y, carrier.x - defender.x);
  const facing = Math.abs(((toCarrier - defender.face) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
  const winChance = facing < Math.PI / 2 ? 0.75 : 0.3;
  if (Math.random() < winChance) {
    ball.owner = defender;
    ball.lastTouch = defender.team;
    defender.speedBoost = 0.5;
    return true;
  }
  return false;
}

// When the ball is loose, the nearest foot traps it.
export function tryTrap(player, ball) {
  if (ball.owner || ball.z > 24) return false;
  if (distance(player, ball) > TUNING.receiveRadius) return false;
  if (ballSpeed(ball) > 520 && player.role !== 'GK') return false;
  ball.owner = player;
  ball.held = 0;
  ball.lastTouch = player.team;
  ball.vx = 0;
  ball.vy = 0;
  return true;
}
