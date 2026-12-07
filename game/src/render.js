// render.js — everything drawn on top of the pitch: the players and the
// ball, the scoreboard and clock, the banners and the confetti. The HUD is
// drawn on the canvas so a screenshot always shows the whole match state.

import { PITCH, TEAMS, COLOURS } from './config.js';

export function drawPlayers(ctx, players, controlled, ball) {
  for (const p of players) {
    const team = TEAMS[p.team];
    const r = p.role === 'GK' ? 15 : 14;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(p.x + 2, p.y + 4, r, r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    // Shirt.
    ctx.fillStyle = team.shirt;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = team.trim;
    ctx.stroke();
    // Shorts wedge at the back of the shirt.
    ctx.fillStyle = team.shorts;
    ctx.beginPath();
    ctx.arc(p.x, p.y + 5, r * 0.55, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.fill();
    // Facing tick, so a pass direction is readable.
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + Math.cos(p.face) * (r + 5), p.y + Math.sin(p.face) * (r + 5));
    ctx.stroke();
    // Number.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.number), p.x, p.y - 1);
    // Stamina ring under the human-controlled player, plus a marker.
    if (p === controlled) {
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 6, 0, Math.PI * 2);
      ctx.stroke();
      const frac = p.stamina / 100;
      ctx.strokeStyle = frac > 0.35 ? '#7dff8a' : '#ff5e4d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 6, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
      ctx.stroke();
      // A small arrow above the controlled player.
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - r - 14);
      ctx.lineTo(p.x - 6, p.y - r - 24);
      ctx.lineTo(p.x + 6, p.y - r - 24);
      ctx.closePath();
      ctx.fill();
    }
  }
}

export function drawBall(ctx, ball) {
  // The shadow stays on the grass; the ball rises above it when chipped.
  const lift = ball.z;
  const scale = 1 + lift / 420;
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 3, 9 * (1 - lift / 900), 5, 0, 0, Math.PI * 2);
  ctx.fill();
  const by = ball.y - lift;
  ctx.fillStyle = COLOURS.ball;
  ctx.beginPath();
  ctx.arc(ball.x, by, 9 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1c1c1c';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Classic pentagon patches, so the ball reads as a ball at a glance.
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(ball.x, by, 3.2 * scale, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(a) * 6.5 * scale, by + Math.sin(a) * 6.5 * scale, 1.6 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function formatClock(secondsLeft) {
  const s = Math.max(0, Math.ceil(secondsLeft));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export function drawScoreboard(ctx, match, width) {
  // One bar across the top band of the screen (y 8..48), above the pitch:
  // label, both shirts, the score, the clock and the shot count, all in a row.
  const boardW = 720;
  const x = (width - boardW) / 2;
  const y = 8;
  ctx.fillStyle = 'rgba(16,24,32,0.94)';
  roundRect(ctx, x, y, boardW, 40, 8);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillStyle = TEAMS[0].shirt;
  ctx.fillText(TEAMS[0].short, x + 168, y + 20);
  ctx.fillStyle = TEAMS[1].shirt;
  ctx.fillText(TEAMS[1].short, x + boardW - 168, y + 20);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 25px system-ui, sans-serif';
  ctx.fillText(`${match.score[0]}  -  ${match.score[1]}`, x + boardW / 2 - 52, y + 21);
  ctx.fillStyle = COLOURS.hudAccent;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(formatClock(match.timeLeft), x + boardW / 2 + 74, y + 21);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(match.phase === 'fulltime' ? 'FULL TIME' : 'DERBY', x + 12, y + 21);
  ctx.textAlign = 'right';
  ctx.fillText(`SHOTS ${match.shots[0]}-${match.shots[1]}`, x + boardW - 12, y + 21);
}

export function drawBanner(ctx, text, subtext, width, height, progress) {
  const alpha = Math.min(1, progress * 3);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(16,24,32,0.55)';
  ctx.fillRect(0, height / 2 - 84, width, 168);
  ctx.fillStyle = COLOURS.hudAccent;
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, width / 2, height / 2 - 18);
  if (subtext) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(subtext, width / 2, height / 2 + 44);
  }
  ctx.restore();
}

export function drawTitleScreen(ctx, width, height) {
  ctx.fillStyle = 'rgba(10,16,22,0.78)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.hudAccent;
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText('HARBOUR LIGHTS DERBY', width / 2, height / 2 - 130);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('Ember Coast Rovers  vs  North Pier Athletic', width / 2, height / 2 - 74);
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('A two-minute five-a-side match under the lights. Shape the move,', width / 2, height / 2 - 18);
  ctx.fillText('pick the pass, then drive the shot home.', width / 2, height / 2 + 10);
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText('Press ENTER or click to kick off', width / 2, height / 2 + 62);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  const lines = [
    'Move  WASD / Arrow keys      Sprint  SHIFT (uses stamina)',
    'Pass  SPACE (to the best runner) or CLICK the pitch to pass there',
    'Shoot  X  —  hold nothing back near the box, the ball can chip',
    'M  mute      R  restart after full time',
  ];
  lines.forEach((line, i) => ctx.fillText(line, width / 2, height / 2 + 108 + i * 26));
}

export function drawFullTime(ctx, match, width, height) {
  ctx.fillStyle = 'rgba(10,16,22,0.82)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  const winner = match.score[0] > match.score[1] ? 0 : match.score[1] > match.score[0] ? 1 : -1;
  ctx.fillStyle = COLOURS.hudAccent;
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText('FULL TIME', width / 2, height / 2 - 120);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(`${TEAMS[0].short}  ${match.score[0]} - ${match.score[1]}  ${TEAMS[1].short}`, width / 2, height / 2 - 52);
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  const verdict = winner === -1
    ? 'Honours even under the lights.'
    : `${TEAMS[winner].name} take the derby.`;
  ctx.fillText(verdict, width / 2, height / 2 + 4);
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText(`Shots  ${match.shots[0]} - ${match.shots[1]}      Passes  ${match.passes[0]} - ${match.passes[1]}`, width / 2, height / 2 + 48);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText('Press R or click to play again', width / 2, height / 2 + 96);
}

// Confetti burst for a goal: small coloured rectangles with gravity.
export class Confetti {
  constructor() {
    this.pieces = [];
  }

  burst(x, y, count) {
    const colours = ['#ffd23e', '#ff6b5e', '#7ec8ff', '#ffffff', '#9dff6e'];
    for (let i = 0; i < count; i++) {
      this.pieces.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 420,
        vy: -Math.random() * 380 - 60,
        colour: colours[i % colours.length],
        size: 4 + Math.random() * 5,
        spin: (Math.random() - 0.5) * 12,
        angle: Math.random() * Math.PI,
        life: 1.6 + Math.random() * 0.8,
      });
    }
  }

  step(dt) {
    for (const p of this.pieces) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 520 * dt;
      p.angle += p.spin * dt;
      p.life -= dt;
    }
    this.pieces = this.pieces.filter((p) => p.life > 0 && p.y < 800);
  }

  draw(ctx) {
    for (const p of this.pieces) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.globalAlpha = Math.min(1, p.life);
      ctx.fillStyle = p.colour;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
      ctx.restore();
    }
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
