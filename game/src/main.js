// main.js — the game loop and the wiring: input to players, AI to the rest,
// the ball to the goal, and the match from kickoff to full time. It also
// stages the four screenshot scenes (?shot=kickoff|play|goal|fulltime),
// which are real states of this same game, and exposes a small debug handle
// (window.__derby) so a play-test can read the match state.

import { PITCH, MATCH, TEAMS, TUNING } from './config.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import {
  makeBall, stepBall, glueBallToPlayer, stepPlayer, kickBall,
  tryTackle, tryTrap, distance, ballSpeed,
} from './physics.js';
import { decideCarrier, decideOffBall, pickControlled, goalX } from './ai.js';
import { Crowd, drawStands, drawPitch, drawGoals } from './pitch.js';
import {
  drawPlayers, drawBall, drawScoreboard, drawBanner,
  drawTitleScreen, drawFullTime, Confetti,
} from './render.js';
import { makeMatch, makePlayers, resetKickoff, startMatch, onGoal, stepMatch } from './match.js';

const VIEW_W = 1052;
const VIEW_H = 800;
const WORLD_Y = 54; // the HUD band above the pitch, in view coordinates

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input(canvas);
const sounds = new SoundBank();
input.onFirstGesture = () => sounds.unlock();

const crowd = new Crowd(20261207);
const confetti = new Confetti();
const match = makeMatch();
const players = makePlayers();
const ball = makeBall();
resetKickoff(players, ball, 0);

let controlled = players[3];
let manualHold = 0; // seconds the human's manual switch stays in force
let aiClock = 0;
let lastTime = performance.now();
let time = 0;

// ---- screenshot staging: real states of the same match, picked by URL ----
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) stageShot(shot);

function stageShot(kind) {
  startMatch(match, players, ball);
  if (kind === 'kickoff') {
    match.phase = 'kickoff';
    match.phaseTime = 0;
  } else if (kind === 'play') {
    match.phase = 'play';
    match.score = [1, 0];
    match.shots = [2, 1];
    match.passes = [9, 6];
    match.timeLeft = 72;
    ball.owner = null;
    ball.x = PITCH.margin + PITCH.width * 0.62;
    ball.y = PITCH.margin + PITCH.height * 0.42;
    ball.vx = 240;
    ball.vy = 60;
    spreadPlayersForPlay();
  } else if (kind === 'goal') {
    match.phase = 'goal';
    match.phaseTime = 0.6;
    match.score = [2, 1];
    match.shots = [5, 3];
    match.passes = [18, 14];
    match.timeLeft = 41;
    match.goalScorer = 0;
    match.banner = 'ROVERS SCORE!';
    ball.x = PITCH.margin + PITCH.width + 12;
    ball.y = PITCH.margin + PITCH.height / 2;
    ball.owner = null;
    crowd.excitement = 1;
    confetti.burst(PITCH.margin + PITCH.width - 40, PITCH.margin + PITCH.height / 2, 90);
  } else if (kind === 'fulltime') {
    match.phase = 'fulltime';
    match.timeLeft = 0;
    match.score = [2, 1];
    match.shots = [7, 5];
    match.passes = [24, 19];
  }
}

function spreadPlayersForPlay() {
  // A mid-attack snapshot: Rovers pushing up the right, Pier dropping back.
  const spots = [
    [0.10, 0.50], [0.30, 0.24], [0.30, 0.76], [0.58, 0.30], [0.62, 0.66],
    [0.90, 0.50], [0.68, 0.26], [0.70, 0.74], [0.52, 0.42], [0.48, 0.60],
  ];
  players.forEach((p, i) => {
    p.x = PITCH.margin + spots[i][0] * PITCH.width;
    p.y = PITCH.margin + spots[i][1] * PITCH.height;
    p.face = p.team === 0 ? 0 : Math.PI;
  });
}

// ---- the human's actions ----

function choosePassTarget(from, towardX, towardY) {
  // The teammate best placed to receive a pass in the chosen direction.
  let best = null;
  let bestScore = -Infinity;
  for (const mate of players) {
    if (mate.team !== from.team || mate === from || mate.role === 'GK') continue;
    const dx = mate.x - from.x;
    const dy = mate.y - from.y;
    const d = Math.hypot(dx, dy);
    if (d < 50 || d > 560) continue;
    const tx = towardX - from.x;
    const ty = towardY - from.y;
    const tl = Math.hypot(tx, ty) || 1;
    const alignment = (dx * tx + dy * ty) / (d * tl);
    const score = alignment * 200 - d * 0.3 + Math.random() * 20;
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  return best;
}

function humanPass(towardX, towardY) {
  if (!ball.owner || ball.owner !== controlled) return;
  const target = choosePassTarget(controlled, towardX, towardY);
  if (target) {
    const tx = target.x + target.vx * 0.25;
    const ty = target.y + target.vy * 0.25;
    kickBall(ball, Math.atan2(ty - ball.y, tx - ball.x), TUNING.passSpeed, 0, controlled.team);
    match.passes[controlled.team]++;
  } else {
    kickBall(ball, Math.atan2(towardY - ball.y, towardX - ball.x), TUNING.passSpeed * 0.8, 0, controlled.team);
  }
  sounds.thump(0.7);
}

function humanShoot() {
  if (!ball.owner || ball.owner !== controlled) return;
  const gx = goalX(controlled.team);
  const gy = PITCH.margin + PITCH.height / 2;
  const dist = Math.hypot(gx - ball.x, gy - ball.y);
  const spread = Math.min(70, 20 + dist * 0.12);
  const aimY = gy + (Math.random() - 0.5) * 2 * spread;
  const lift = dist > 200 ? TUNING.shotLift * (0.8 + Math.random() * 0.4) : 30;
  kickBall(ball, Math.atan2(aimY - ball.y, gx - ball.x), TUNING.shotSpeed, lift, controlled.team);
  match.shots[controlled.team]++;
  sounds.thump(1);
}

// ---- one frame ----

function frame(now) {
  const dt = Math.min(0.033, (now - lastTime) / 1000);
  lastTime = now;
  time += dt;

  // Global keys, whatever the phase.
  if (input.wasPressed('m')) sounds.toggleMute();
  if (match.phase === 'title') {
    if (input.wasPressed('enter', ' ') || input.mouse.clicked) {
      sounds.click();
      startMatch(match, players, ball);
      sounds.whistle(1);
      input.mouse.clicked = false; // the kickoff click must not also pass
    }
  } else if (match.phase === 'fulltime') {
    if (input.wasPressed('r', 'enter', ' ') || input.mouse.clicked) {
      sounds.click();
      startMatch(match, players, ball);
      sounds.whistle(1);
      input.mouse.clicked = false;
    }
  }

  if (match.phase === 'play' || match.phase === 'kickoff') {
    // Who the human drives: the carrier, else the nearest shirt; Q cycles.
    if (input.wasPressed('q', 'tab')) {
      const mates = players.filter((p) => p.team === 0 && p.role !== 'GK');
      const i = mates.indexOf(controlled);
      controlled = mates[(i + 1) % mates.length];
      manualHold = 2;
    }
    manualHold = Math.max(0, manualHold - dt);
    if (manualHold <= 0) {
      const pick = pickControlled(players, 0, ball);
      if (pick) controlled = pick;
    }

    // Human movement and actions.
    const move = input.moveVector();
    if (move) {
      stepPlayer(controlled, move, input.sprinting, dt);
    } else {
      stepPlayer(controlled, { x: 0, y: 0 }, false, dt);
    }
    if (input.wasPressed(' ', 'space')) humanPass(controlled.x + Math.cos(controlled.face) * 300, controlled.y + Math.sin(controlled.face) * 300);
    if (input.wasPressed('x', 'k')) humanShoot();
    if (input.mouse.clicked) {
      const world = screenToWorld(input.mouse.clickX, input.mouse.clickY);
      humanPass(world.x, world.y);
    }
    // Pressing: the human's shirt lunges when it gets close to the carrier.
    if (ball.owner && ball.owner.team !== 0) tryTackle(controlled, ball);

    // The other nine shirts think.
    aiClock += dt;
    for (const p of players) {
      if (p === controlled) continue;
      if (ball.owner === p) {
        const action = decideCarrier(p, ball, players, dt, match);
        if (action.kind === 'dribble') stepPlayer(p, action.move, action.sprint, dt);
      } else {
        const action = decideOffBall(p, ball, players, dt, match);
        if (action.kind === 'move') stepPlayer(p, action.move, action.move.sprint, dt);
      }
    }

    // The ball: glued to a dribbler's feet, or free and rolling.
    if (ball.owner) {
      glueBallToPlayer(ball, ball.owner, dt);
      if (ball.owner === controlled && move) ball.owner.face = Math.atan2(move.y, move.x);
    } else {
      const goal = stepBall(ball, dt);
      if (goal) {
        const scorer = onGoal(match, goal);
        sounds.goalHorn();
        sounds.cheer(2.5);
        sounds.setCrowdExcitement(1);
        crowd.excitement = 1;
        const gx = goal === 'goal-right' ? PITCH.margin + PITCH.width : PITCH.margin;
        confetti.burst(gx, PITCH.margin + PITCH.height / 2, 120);
      } else {
        for (const p of players) tryTrap(p, ball);
      }
    }

    // The crowd wakes up when the ball gets near a goal.
    const nearGoal = Math.min(
      Math.abs(ball.x - PITCH.margin),
      Math.abs(ball.x - (PITCH.margin + PITCH.width)),
    );
    const targetExcitement = match.phase === 'goal' ? 1 : nearGoal < 240 ? 0.55 : 0.12;
    crowd.excitement += (targetExcitement - crowd.excitement) * dt * 0.8;
    sounds.setCrowdExcitement(crowd.excitement * 0.7);

    // Phase machine: kickoff whistle, goal reset, full-time whistle.
    const events = stepMatch(match, dt);
    for (const event of events) {
      if (event === 'whistle-kickoff') sounds.whistle(1);
      if (event === 'resume') resetKickoff(players, ball, match.concededTeam);
      if (event === 'fulltime') {
        sounds.whistle(3);
        sounds.setCrowdExcitement(0.4);
      }
    }
  }

  if (match.phase === 'goal') {
    const events = stepMatch(match, dt);
    for (const event of events) {
      if (event === 'resume') resetKickoff(players, ball, match.concededTeam);
    }
    confetti.step(dt);
  }
  if (match.phase === 'fulltime') confetti.step(dt);

  draw();
  input.endFrame();
  requestAnimationFrame(frame);
}

// ---- drawing ----

function viewScale() {
  return Math.min(canvas.width / VIEW_W, canvas.height / VIEW_H);
}

function screenToWorld(sx, sy) {
  const s = viewScale();
  const ox = (canvas.width - VIEW_W * s) / 2;
  const oy = (canvas.height - VIEW_H * s) / 2;
  return { x: (sx - ox) / s, y: (sy - oy) / s - WORLD_Y };
}

function draw() {
  ctx.fillStyle = '#101820';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const s = viewScale();
  const ox = (canvas.width - VIEW_W * s) / 2;
  const oy = (canvas.height - VIEW_H * s) / 2;

  // Stands and boards fill the whole screen behind everything.
  ctx.save();
  ctx.translate(ox, oy + WORLD_Y * s);
  ctx.scale(s, s);
  drawStands(ctx, VIEW_W, VIEW_H - WORLD_Y);
  crowd.draw(ctx, time);
  drawPitch(ctx);
  drawGoals(ctx);
  drawPlayers(ctx, players, match.phase === 'play' ? controlled : null, ball);
  drawBall(ctx, ball);
  confetti.draw(ctx);
  ctx.restore();

  drawScoreboard(ctx, match, canvas.width);

  if (match.phase === 'title') drawTitleScreen(ctx, canvas.width, canvas.height);
  if (match.phase === 'goal' && match.banner) {
    drawBanner(ctx, 'GOAL!', `${TEAMS[match.goalScorer].name} — ${match.score[0]} : ${match.score[1]}`, canvas.width, canvas.height, match.phaseTime);
  }
  if (match.phase === 'fulltime') drawFullTime(ctx, match, canvas.width, canvas.height);
}

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

// A small handle for play-tests: read the match without touching the DOM.
window.__derby = {
  match,
  players,
  ball,
  get controlled() { return controlled; },
  start: () => startMatch(match, players, ball),
  summary: () => match,
};

requestAnimationFrame(frame);
