// ai.js — how the eleven other shirts think. Each team has one simple plan:
// with the ball, shape a move (support runs, a pass when pressed, a shot
// when the angle is there); without it, press the carrier and stay goal-side.
// The human's team uses the same brains for its four uncontrolled players.

import { PITCH, TUNING } from './config.js';
import { distance, kickBall, tryTackle } from './physics.js';

export function goalX(teamId) {
  // The goal this team attacks.
  return teamId === 0 ? PITCH.margin + PITCH.width : PITCH.margin;
}

export function ownGoalX(teamId) {
  return teamId === 0 ? PITCH.margin : PITCH.margin + PITCH.width;
}

function angleTo(from, x, y) {
  return Math.atan2(y - from.y, x - from.x);
}

function moveToward(player, x, y, sprint) {
  const d = Math.hypot(x - player.x, y - player.y);
  if (d < 4) return { x: 0, y: 0 };
  return { x: (x - player.x) / d, y: (y - player.y) / d, sprint: !!sprint };
}

function nearestOpponent(player, players) {
  let best = null;
  let bestD = Infinity;
  for (const p of players) {
    if (p.team === player.team) continue;
    const d = distance(player, p);
    if (d < bestD) { bestD = d; best = p; }
  }
  return { player: best, dist: bestD };
}

function bestPassTarget(carrier, teammates) {
  // The teammate furthest upfield who is not tightly marked, preferring
  // one roughly ahead of the carrier's run.
  let best = null;
  let bestScore = -Infinity;
  for (const mate of teammates) {
    if (mate === carrier || mate.role === 'GK') continue;
    const forward = carrier.team === 0 ? mate.x - carrier.x : carrier.x - mate.x;
    const d = distance(carrier, mate);
    if (d < 60 || d > 520) continue;
    const score = forward * 1.4 - d * 0.25 + Math.random() * 40;
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  return best;
}

export function decideCarrier(player, ball, players, dt, state) {
  // Returns an action: { move, pass, shoot } for the player with the ball.
  const gx = goalX(player.team);
  const gy = PITCH.margin + PITCH.height / 2;
  const goalDist = Math.hypot(gx - player.x, gy - player.y);
  const press = nearestOpponent(player, players);
  const pressed = press.dist < 70;
  const upfield = player.team === 0 ? 1 : -1;

  // Shoot when close, central, and the keeper is not set.
  if (goalDist < 260 && Math.abs(player.y - gy) < 150) {
    const aimY = gy + (Math.random() - 0.5) * 90;
    const lift = goalDist > 170 ? TUNING.shotLift * (0.7 + Math.random() * 0.5) : 40;
    kickBall(ball, Math.atan2(aimY - player.y, gx - player.x), TUNING.shotSpeed, lift, player.team);
    state.shots[player.team]++;
    return { kind: 'shoot' };
  }

  // Pass when pressed, or when a teammate is clearly better placed.
  if (pressed || Math.random() < 0.02) {
    const mates = players.filter((p) => p.team === player.team);
    const target = bestPassTarget(player, mates);
    if (target && (pressed || Math.random() < 0.6)) {
      const lead = 0.25;
      const tx = target.x + target.vx * lead;
      const ty = target.y + target.vy * lead;
      kickBall(ball, angleTo(player, tx, ty), TUNING.passSpeed, 0, player.team);
      state.passes[player.team]++;
      return { kind: 'pass', target };
    }
  }

  // Otherwise dribble upfield, steering around the nearest defender.
  let mx = upfield;
  let my = 0;
  if (press.player) {
    const away = angleTo(press.player, player.x, player.y);
    mx = Math.cos(away) * 0.6 + upfield * 0.8;
    my = Math.sin(away) * 0.6;
  }
  // Drift toward the open flank when the middle is crowded.
  const mid = PITCH.margin + PITCH.height / 2;
  if (Math.abs(player.y - mid) < 60) my += (player.y < mid ? -1 : 1) * 0.3;
  const len = Math.hypot(mx, my) || 1;
  return { kind: 'dribble', move: { x: mx / len, y: my / len }, sprint: pressed };
}

export function decideOffBall(player, ball, players, dt, state) {
  const myTeamHasBall = ball.lastTouch === player.team;
  const gx = goalX(player.team);
  const ogx = ownGoalX(player.team);
  const midY = PITCH.margin + PITCH.height / 2;

  if (player.role === 'GK') {
    // Shuffle along the line, tracking the ball, and come out for loose balls.
    const targetY = midY + (ball.y - midY) * 0.55;
    const out = ball.owner === null && Math.abs(ball.x - ogx) < 190 ? 46 : 12;
    const tx = ogx + (player.team === 0 ? out : -out);
    return { kind: 'move', move: moveToward(player, tx, targetY, false) };
  }

  if (myTeamHasBall) {
    // Support: hold a lane upfield, spread wide, never stand on the carrier.
    const upfield = player.team === 0 ? 1 : -1;
    const lane = player.index % 2 === 0 ? -1 : 1;
    const tx = ball.x + upfield * (90 + player.index * 46);
    const ty = midY + lane * (110 + (player.index % 2) * 40);
    const clampedX = Math.min(PITCH.margin + PITCH.width - 40, Math.max(PITCH.margin + 40, tx));
    const clampedY = Math.min(PITCH.margin + PITCH.height - 40, Math.max(PITCH.margin + 40, ty));
    return { kind: 'move', move: moveToward(player, clampedX, clampedY, false) };
  }

  // Defending: the two nearest outfielders press, the rest stay goal-side
  // between their man and our goal, ready to cut a passing lane.
  const teammates = players.filter((p) => p.team === player.team && p.role !== 'GK');
  const sorted = [...teammates].sort((a, b) => distance(a, ball) - distance(b, ball));
  const pressers = sorted.slice(0, 2);
  if (pressers.includes(player)) {
    if (ball.owner) tryTackle(player, ball);
    const tx = ball.x + (ball.owner ? ball.owner.vx * 0.15 : 0);
    const ty = ball.y + (ball.owner ? ball.owner.vy * 0.15 : 0);
    const dir = moveToward(player, tx, ty, true);
    return { kind: 'move', move: dir };
  }
  const gx2 = ogx;
  const tx = player.homeX * 0.55 + gx2 * 0.45 + (ball.x - gx2) * 0.18;
  const ty = player.homeY * 0.6 + ball.y * 0.4;
  return { kind: 'move', move: moveToward(player, tx, ty, false) };
}

// Pick the outfield teammate who should be under the human's thumbs: the
// carrier when we have the ball, otherwise the nearest to it.
export function pickControlled(players, teamId, ball) {
  const mates = players.filter((p) => p.team === teamId && p.role !== 'GK');
  if (ball.owner && ball.owner.team === teamId) return ball.owner;
  let best = mates[0];
  let bestD = Infinity;
  for (const p of mates) {
    const d = distance(p, ball);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}
