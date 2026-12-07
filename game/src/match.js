// match.js — the match itself: its phases, its clock, its goals and its end.
// The game loop asks this file what phase the match is in and what just
// happened; it never decides rules on its own.

import { PITCH, MATCH, TEAMS, FORMATION } from './config.js';
import { makeBall, makePlayer } from './physics.js';

export function makeMatch() {
  return {
    phase: 'title', // title | kickoff | play | goal | fulltime
    phaseTime: 0, // seconds spent in the current phase
    timeLeft: MATCH.lengthSeconds,
    score: [0, 0],
    shots: [0, 0],
    passes: [0, 0],
    goalScorer: -1, // team that just scored, or -1
    concededTeam: -1, // team that conceded, kicks off again
    banner: null,
  };
}

export function makePlayers() {
  const players = [];
  for (let team = 0; team < 2; team++) {
    FORMATION.forEach((slot, i) => {
      const fx = team === 0 ? slot.x : 1 - slot.x;
      const x = PITCH.margin + fx * PITCH.width;
      const y = PITCH.margin + slot.y * PITCH.height;
      players.push(makePlayer(team, i, slot.role, x, y));
    });
  }
  return players;
}

// Put everyone back on their kickoff marks after a goal or at the start.
// `kickingOff` is the team that takes the kickoff.
export function resetKickoff(players, ball, kickingOff) {
  const fresh = makePlayers();
  for (let i = 0; i < players.length; i++) {
    players[i].x = fresh[i].x;
    players[i].y = fresh[i].y;
    players[i].vx = 0;
    players[i].vy = 0;
    players[i].stamina = 100;
    players[i].tackleTimer = 0;
    players[i].homeX = fresh[i].x;
    players[i].homeY = fresh[i].y;
    players[i].face = fresh[i].face;
  }
  ball.x = PITCH.margin + PITCH.width / 2;
  ball.y = PITCH.margin + PITCH.height / 2;
  ball.vx = 0;
  ball.vy = 0;
  ball.z = 0;
  ball.vz = 0;
  ball.held = 0;
  ball.lastTouch = kickingOff;
  // The kickoff taker stands on the ball.
  const taker = players.find((p) => p.team === kickingOff && p.role === 'FW' && p.index === 3);
  if (taker) {
    taker.x = ball.x - (kickingOff === 0 ? 22 : -22);
    taker.y = ball.y + 6;
    taker.face = kickingOff === 0 ? 0 : Math.PI;
    ball.owner = taker;
  } else {
    ball.owner = null;
  }
}

export function startMatch(match, players, ball) {
  match.score = [0, 0];
  match.shots = [0, 0];
  match.passes = [0, 0];
  match.timeLeft = MATCH.lengthSeconds;
  match.goalScorer = -1;
  resetKickoff(players, ball, 0);
  match.phase = 'kickoff';
  match.phaseTime = 0;
  match.banner = null;
}

// Called when the ball crosses a goal line inside the mouth.
// `side` is 'goal-left' or 'goal-right'; the team attacking that goal scores.
export function onGoal(match, side) {
  const scorer = side === 'goal-right' ? 0 : 1; // home attacks right
  match.score[scorer]++;
  match.goalScorer = scorer;
  match.concededTeam = 1 - scorer;
  match.phase = 'goal';
  match.phaseTime = 0;
  match.banner = `${TEAMS[scorer].short} SCORE!`;
  return scorer;
}

// Advance the clock and the phase machine. Returns events the loop should
// act on: 'whistle-kickoff', 'resume', 'fulltime'.
export function stepMatch(match, dt) {
  match.phaseTime += dt;
  const events = [];
  if (match.phase === 'kickoff' && match.phaseTime >= MATCH.kickoffCountdown) {
    match.phase = 'play';
    match.phaseTime = 0;
    events.push('whistle-kickoff');
  } else if (match.phase === 'goal' && match.phaseTime >= MATCH.goalCelebration) {
    match.phase = 'kickoff';
    match.phaseTime = 0;
    match.banner = null;
    events.push('resume');
  }
  if (match.phase === 'play') {
    match.timeLeft -= dt;
    if (match.timeLeft <= 0) {
      match.timeLeft = 0;
      match.phase = 'fulltime';
      match.phaseTime = 0;
      match.banner = null;
      events.push('fulltime');
    }
  }
  return events;
}

export function matchSummary(match) {
  const winner = match.score[0] > match.score[1] ? 0
    : match.score[1] > match.score[0] ? 1 : -1;
  return {
    home: TEAMS[0].name,
    away: TEAMS[1].name,
    score: [...match.score],
    winner,
    shots: [...match.shots],
    passes: [...match.passes],
  };
}
