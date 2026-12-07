// pitch.js — draws the ground the match is played on: stands, crowd, grass,
// lines, goals and nets. The crowd is a field of dots that jumps when the
// excitement rises, so a goal is visible in the stands as well as on the pitch.

import { PITCH, COLOURS } from './config.js';

export class Crowd {
  constructor(seed) {
    this.fans = [];
    let s = seed;
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
    const palette = ['#ffd23e', '#ff6b5e', '#7ec8ff', '#ffffff', '#ff9ff3', '#9dff6e', '#ffb347'];
    // Fans sit in the four stands that ring the pitch.
    const zones = [
      { x0: 0, y0: 0, x1: 1052, y1: 34 }, // north stand
      { x0: 0, y0: 712, x1: 1052, y1: 746 }, // south stand
      { x0: 0, y0: 34, x1: 30, y1: 712 }, // west stand
      { x0: 1022, y0: 34, x1: 1052, y1: 712 }, // east stand
    ];
    for (const zone of zones) {
      for (let y = zone.y0 + 5; y < zone.y1 - 4; y += 11) {
        for (let x = zone.x0 + 5; x < zone.x1 - 4; x += 11) {
          if (rand() < 0.72) {
            this.fans.push({
              x: x + rand() * 4,
              y,
              colour: palette[Math.floor(rand() * palette.length)],
              phase: rand() * Math.PI * 2,
              speed: 2 + rand() * 3,
            });
          }
        }
      }
    }
    this.excitement = 0; // 0 calm .. 1 roaring
  }

  draw(ctx, time) {
    for (const fan of this.fans) {
      const jump = this.excitement > 0.15
        ? Math.abs(Math.sin(time * fan.speed + fan.phase)) * this.excitement * 7
        : 0;
      ctx.fillStyle = fan.colour;
      ctx.fillRect(fan.x - 2, fan.y - 2 - jump, 4, 4);
    }
  }
}

export function drawStands(ctx, width, height) {
  ctx.fillStyle = COLOURS.stand;
  ctx.fillRect(0, 0, width, height);
  // Roof beams over the north and south stands.
  ctx.fillStyle = COLOURS.standRoof;
  ctx.fillRect(0, 0, width, 10);
  ctx.fillRect(0, height - 10, width, 10);
  // Advertising boards between the stands and the grass.
  const boards = ['#e0392f', '#1789a8', '#ffd23e', '#ffffff', '#ff6b5e'];
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = boards[i % boards.length];
    ctx.fillRect(30 + i * 40, 34, 38, 6);
    ctx.fillRect(30 + i * 40, 706, 38, 6);
  }
}

export function drawPitch(ctx) {
  const x0 = PITCH.margin;
  const y0 = PITCH.margin;
  const w = PITCH.width;
  const h = PITCH.height;

  // Mown stripes across the grass.
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 === 0 ? COLOURS.grassA : COLOURS.grassB;
    ctx.fillRect(x0 + (i * w) / 12, y0, w / 12, h);
  }

  ctx.strokeStyle = COLOURS.line;
  ctx.fillStyle = COLOURS.line;
  ctx.lineWidth = 2.5;

  // Boundary.
  ctx.strokeRect(x0, y0, w, h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(x0 + w / 2, y0);
  ctx.lineTo(x0 + w / 2, y0 + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x0 + w / 2, y0 + h / 2, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x0 + w / 2, y0 + h / 2, 4, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes, six-yard boxes and penalty spots, both ends.
  for (const side of [0, 1]) {
    const gx = side === 0 ? x0 : x0 + w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(side === 0 ? x0 : x0 + w - 132, y0 + 108, 132, h - 216);
    ctx.strokeRect(side === 0 ? x0 : x0 + w - 52, y0 + 188, 52, h - 376);
    ctx.beginPath();
    ctx.arc(gx + dir * 96, y0 + h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    ctx.beginPath();
    ctx.arc(gx, side === 0 ? y0 : y0, 12, 0, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(gx, y0 + h, 12, -Math.PI / 2, 0);
    ctx.stroke();
  }
}

export function drawGoals(ctx) {
  const y0 = PITCH.margin;
  const h = PITCH.height;
  const mouthTop = y0 + (h - PITCH.goalMouth) / 2;
  const mouthBottom = mouthTop + PITCH.goalMouth;
  for (const side of [0, 1]) {
    const lineX = side === 0 ? PITCH.margin : PITCH.margin + PITCH.width;
    const netX = side === 0 ? lineX - PITCH.goalDepth : lineX;
    // Net: white mesh behind the line.
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(netX, mouthTop, PITCH.goalDepth, PITCH.goalMouth);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    for (let y = mouthTop; y <= mouthBottom; y += 10) {
      ctx.beginPath(); ctx.moveTo(netX, y); ctx.lineTo(netX + PITCH.goalDepth, y); ctx.stroke();
    }
    for (let x = netX; x <= netX + PITCH.goalDepth; x += 10) {
      ctx.beginPath(); ctx.moveTo(x, mouthTop); ctx.lineTo(x, mouthBottom); ctx.stroke();
    }
    // Posts and crossbar.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(lineX - 3, mouthTop - 4, 6, 8);
    ctx.fillRect(lineX - 3, mouthBottom - 4, 6, 8);
    ctx.fillRect(lineX - 3, mouthTop - 4, 6, PITCH.goalMouth + 8);
  }
}
