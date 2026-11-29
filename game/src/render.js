// TUMBLEWORKS — rendering: the world, its materials, stress and debris,
// drawn on one canvas. Materials carry texture and weight: wood shows
// grain, steel shows rivets, and a beam under strain glows red before
// it snaps, so force is visible in every screenshot.

import { PALETTE, WORLD } from './config.js';

export function makeRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const clouds = [
    { x: 120, y: 90, s: 1.2 },
    { x: 480, y: 60, s: 0.9 },
    { x: 820, y: 110, s: 1.4 },
    { x: 1120, y: 70, s: 0.8 },
  ];

  function sky() {
    const grad = ctx.createLinearGradient(0, 0, 0, WORLD.height);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(0.7, PALETTE.skyBottom);
    grad.addColorStop(1, '#e8d9a0');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const c of clouds) {
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, 46 * c.s, 16 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x + 30 * c.s, c.y + 6, 34 * c.s, 13 * c.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Distant hills.
    ctx.fillStyle = 'rgba(111,160,90,0.45)';
    ctx.beginPath();
    ctx.moveTo(0, 620);
    ctx.quadraticCurveTo(320, 520, 640, 600);
    ctx.quadraticCurveTo(960, 660, 1280, 580);
    ctx.lineTo(1280, 720);
    ctx.lineTo(0, 720);
    ctx.fill();
  }

  function ground(world) {
    for (const seg of world.ground) {
      const isTop = seg.y1 === seg.y2 && seg.y1 < WORLD.height - 40;
      ctx.strokeStyle = PALETTE.cliff;
      ctx.lineWidth = isTop ? 10 : 6;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();
      if (isTop) {
        ctx.strokeStyle = PALETTE.cliffTop;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1 - 5);
        ctx.lineTo(seg.x2, seg.y2 - 5);
        ctx.stroke();
      }
    }
    // The pit: dark depth between the cliffs.
    ctx.fillStyle = 'rgba(40,26,16,0.55)';
    ctx.fillRect(0, WORLD.height - 40, WORLD.width, 40);
  }

  function beamColor(beam) {
    const base = beam.kind === 'steel' ? '#8fa3b8' : '#b07a3e';
    const dark = beam.kind === 'steel' ? '#5d6f82' : '#7d5426';
    const heat = Math.min(1, beam.strain / (beam.breakStrain * 0.8));
    if (heat < WORLD.stressGlow) return { base, dark, heat };
    const mix = (heat - WORLD.stressGlow) / (1 - WORLD.stressGlow);
    return { base: blend(base, '#e23b2e', mix), dark: blend(dark, '#8f1d12', mix), heat };
  }

  function blend(hexA, hexB, t) {
    const a = parseInt(hexA.slice(1), 16);
    const b = parseInt(hexB.slice(1), 16);
    const r = Math.round(((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * t);
    const g = Math.round(((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * t);
    const bl = Math.round((a & 255) + ((b & 255) - (a & 255)) * t);
    return `rgb(${r},${g},${bl})`;
  }

  function drawBeam(beam) {
    if (beam.broken) return;
    const { base, dark } = beamColor(beam);
    const dx = beam.b.x - beam.a.x;
    const dy = beam.b.y - beam.a.y;
    const len = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);
    const width = beam.kind === 'steel' ? 7 : 9;
    ctx.save();
    ctx.translate(beam.a.x, beam.a.y);
    ctx.rotate(angle);
    ctx.fillStyle = base;
    ctx.fillRect(0, -width / 2, len, width);
    ctx.fillStyle = dark;
    ctx.fillRect(0, width / 2 - 2, len, 2);
    if (beam.kind === 'wood') {
      ctx.strokeStyle = 'rgba(125,84,38,0.7)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(4, -1);
      ctx.lineTo(len - 4, -1);
      ctx.moveTo(4, 1.5);
      ctx.lineTo(len - 4, 1.5);
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      for (let x = 8; x < len - 4; x += 18) {
        ctx.beginPath();
        ctx.arc(x, 0, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawRope(rope) {
    if (rope.broken) return;
    const sag = Math.max(0, (rope.rest - Math.hypot(rope.b.x - rope.a.x, rope.b.y - rope.a.y)) * 0.4 + 8);
    const mx = (rope.a.x + rope.b.x) / 2;
    const my = (rope.a.y + rope.b.y) / 2 + sag;
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(rope.a.x, rope.a.y);
    ctx.quadraticCurveTo(mx, my, rope.b.x, rope.b.y);
    ctx.stroke();
  }

  function drawJoint(p) {
    ctx.fillStyle = p.pin ? '#3d3d4d' : '#f2ead8';
    ctx.strokeStyle = '#1d2733';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.pin ? 7 : 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (p.pin) {
      ctx.fillStyle = '#f2ead8';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawWheel(wheel) {
    const p = wheel.point;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = '#23232e';
    ctx.beginPath();
    ctx.arc(0, 0, wheel.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = wheel.motor ? '#c94f3d' : '#8fa3b8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, wheel.radius - 2, 0, Math.PI * 2);
    ctx.stroke();
    const spin = Math.atan2(p.y - p.oy, p.x - p.ox);
    ctx.rotate(spin * 2);
    ctx.strokeStyle = '#f2ead8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-wheel.radius + 4, 0);
    ctx.lineTo(wheel.radius - 4, 0);
    ctx.moveTo(0, -wheel.radius + 4);
    ctx.lineTo(0, wheel.radius - 4);
    ctx.stroke();
    if (wheel.motor) {
      ctx.fillStyle = '#c94f3d';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBall(ball) {
    const p = ball.point;
    ctx.fillStyle = '#4d4d5c';
    ctx.beginPath();
    ctx.arc(p.x, p.y, ball.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2c2c38';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(p.x - 5, p.y - 6, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBalloon(point) {
    ctx.strokeStyle = '#5d4a32';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(point.x, point.y);
    ctx.lineTo(point.x, point.y - 34);
    ctx.stroke();
    ctx.fillStyle = '#e25b7a';
    ctx.beginPath();
    ctx.ellipse(point.x, point.y - 52, 14, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a8324f';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(point.x - 5, point.y - 58, 4, 7, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawParticles(particles) {
    for (const pt of particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawGhost(ghost) {
    if (!ghost) return;
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = ghost.valid ? '#3fae5a' : '#e23b2e';
    ctx.lineWidth = 8;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(ghost.x1, ghost.y1);
    ctx.lineTo(ghost.x2, ghost.y2);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#1d2733';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(ghost.label, ghost.x2 + 10, ghost.y2 - 8);
  }

  function drawTarget(target) {
    if (!target) return;
    ctx.save();
    ctx.strokeStyle = '#3fae5a';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 6]);
    ctx.strokeRect(target.x - 30, target.y - 46, 60, 92);
    ctx.restore();
    ctx.fillStyle = '#3fae5a';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GOAL', target.x, target.y - 52);
    ctx.textAlign = 'left';
  }

  function draw(world, particles, ghost, target) {
    ctx.clearRect(0, 0, WORLD.width, WORLD.height);
    sky();
    ground(world);
    drawTarget(target);
    for (const rope of world.ropes) drawRope(rope);
    for (const beam of world.beams) drawBeam(beam);
    for (const p of world.points) {
      if (p.pin || world.beams.some((b) => !b.broken && (b.a === p || b.b === p))) drawJoint(p);
    }
    for (const wheel of world.wheels) drawWheel(wheel);
    for (const ball of world.balls) drawBall(ball);
    for (const b of world.balloons) drawBalloon(b.point);
    drawParticles(particles);
    drawGhost(ghost);
  }

  return { draw, ctx };
}
