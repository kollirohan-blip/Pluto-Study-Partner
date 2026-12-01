import {
  LIMITS,
  DORSAL,
  NAIL_BED,
  NAIL_TOP,
  TIP_AND_VENTRAL,
  LM,
  READING,
  FIG_W,
  FIG_H,
  figureBox,
  samplePath,
  profileAt,
  DETAILS,
} from './fingerGeometry.js';

const C = {
  bg: '#061015',
  line: '94, 242, 222', // rgb for rgba()
  white: '#EAF7F5',
  warn: '#FFB547',
  dim: 'rgba(94, 242, 222, 0.45)',
};
const MONO = '"IBM Plex Mono", ui-monospace, monospace';

/**
 * Paints the high-contrast diagnostic layer that the fluid reveals.
 * w/h are CSS px; the canvas is sized w*dpr x h*dpr.
 */
export function drawDiagnostic(canvas, w, h, dpr) {
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Base + vignette
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, w, h);
  const vg = ctx.createRadialGradient(w * 0.62, h * 0.55, 0, w * 0.62, h * 0.55, Math.max(w, h) * 0.8);
  vg.addColorStop(0, 'rgba(20, 60, 64, 0.55)');
  vg.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);

  drawGrid(ctx, w, h);

  const box = figureBox(w, h);
  const P = (x, y) => [box.x + (x / FIG_W) * box.w, box.y + (y / FIG_H) * box.h];
  const s = box.w / FIG_W; // scale factor normalized -> px

  drawFingerMesh(ctx, P, s, box);
  drawLovibond(ctx, P, s);
  drawCalipers(ctx, P, s);
  drawLandmarks(ctx, P);
  drawRoi(ctx, P, box);
  drawReadout(ctx, w, h, box);
}

function drawGrid(ctx, w, h) {
  const minor = 16;
  const major = 80;
  ctx.lineWidth = 1;

  ctx.strokeStyle = `rgba(${C.line}, 0.055)`;
  ctx.beginPath();
  for (let x = 0.5; x < w; x += minor) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let y = 0.5; y < h; y += minor) {
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();

  ctx.strokeStyle = `rgba(${C.line}, 0.13)`;
  ctx.beginPath();
  for (let x = 0.5; x < w; x += major) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let y = 0.5; y < h; y += major) {
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();

  // Intersection crosses + coordinates
  ctx.font = `400 9px ${MONO}`;
  ctx.fillStyle = `rgba(${C.line}, 0.42)`;
  ctx.strokeStyle = `rgba(${C.line}, 0.4)`;
  ctx.textBaseline = 'top';
  for (let x = major; x < w; x += major) {
    for (let y = major; y < h; y += major) {
      ctx.beginPath();
      ctx.moveTo(x - 3, y + 0.5);
      ctx.lineTo(x + 4, y + 0.5);
      ctx.moveTo(x + 0.5, y - 3);
      ctx.lineTo(x + 0.5, y + 4);
      ctx.stroke();
      if ((x / major + y / major) % 3 === 0) {
        ctx.fillText(`${pad(x)}.${pad(y)}`, x + 5, y + 4);
      }
    }
  }

  // Edge rulers
  ctx.fillStyle = `rgba(${C.line}, 0.55)`;
  for (let y = 0; y < h; y += 8) {
    const len = y % major === 0 ? 10 : y % 40 === 0 ? 6 : 3;
    ctx.fillRect(0, y, len, 1);
    ctx.fillRect(w - len, y, len, 1);
  }
  for (let x = 0; x < w; x += 8) {
    const len = x % major === 0 ? 10 : x % 40 === 0 ? 6 : 3;
    ctx.fillRect(x, h - len, 1, len);
  }
}

function outlinePath(ctx, P) {
  ctx.beginPath();
  tracePath(ctx, P, DORSAL);
  tracePath(ctx, P, NAIL_TOP, true);
  tracePath(ctx, P, TIP_AND_VENTRAL, true);
  ctx.closePath();
}

function drawFingerMesh(ctx, P, s, box) {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Soft volume fill: lit from above, so the form reads as round
  outlinePath(ctx, P);
  const [, gTop] = P(0, 220);
  const [, gBot] = P(0, 440);
  const vol = ctx.createLinearGradient(0, gTop, 0, gBot);
  vol.addColorStop(0, `rgba(${C.line}, 0.10)`);
  vol.addColorStop(0.45, `rgba(${C.line}, 0.03)`);
  vol.addColorStop(1, `rgba(${C.line}, 0.08)`);
  ctx.fillStyle = vol;
  ctx.fill();

  ctx.save();
  outlinePath(ctx, P);
  ctx.clip();

  // Longitudinal lines wrapped around the volume (projected meridians)
  const meridians = [-0.78, -0.55, -0.3, -0.08, 0.14, 0.36, 0.58, 0.8];
  for (const m of meridians) {
    const phi = m * (Math.PI / 2); // -90 top .. +90 bottom (side view)
    ctx.beginPath();
    let started = false;
    for (let x = 0; x <= 940; x += 6) {
      const pr = profileAt(x);
      if (!pr) continue;
      const cy = (pr[0] + pr[1]) / 2;
      const ry = (pr[1] - pr[0]) / 2;
      const [px, py] = P(x, cy + Math.sin(phi) * ry);
      if (!started) {
        ctx.moveTo(px, py);
        started = true;
      } else ctx.lineTo(px, py);
    }
    const a = 0.1 + 0.2 * Math.cos(phi);
    ctx.strokeStyle = `rgba(${C.line}, ${a})`;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Cross-section rings: front half solid, far half dashed
  for (let x = 30; x <= 925; x += 42) {
    const pr = profileAt(x);
    if (!pr) continue;
    const cy = (pr[0] + pr[1]) / 2;
    const ry = ((pr[1] - pr[0]) / 2) * s;
    const rx = Math.max(2, ry * 0.2);
    const [cx, py] = P(x, cy);
    ctx.beginPath();
    ctx.ellipse(cx, py, rx, ry, 0, -Math.PI / 2, Math.PI / 2);
    ctx.strokeStyle = `rgba(${C.line}, 0.3)`;
    ctx.setLineDash([]);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, py, rx, ry, 0, Math.PI / 2, (3 * Math.PI) / 2);
    ctx.strokeStyle = `rgba(${C.line}, 0.12)`;
    ctx.setLineDash([2, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Fingerprint ridges on the pad (whorl centred under the nail's distal third)
  const [wx, wy] = P(868, 392);
  ctx.strokeStyle = `rgba(${C.line}, 0.22)`;
  ctx.lineWidth = 0.8;
  for (let r = 6; r < 110; r += 6) {
    ctx.beginPath();
    ctx.ellipse(wx, wy, r * s * 1.25, r * s * 0.5, -0.12, Math.PI * 0.05, Math.PI * 0.95);
    ctx.stroke();
  }
  ctx.restore();

  // Nail plate: filled, with the lunula
  ctx.beginPath();
  tracePath(ctx, P, NAIL_TOP);
  const bed = samplePath(NAIL_BED).reverse();
  for (const [x, y] of bed) ctx.lineTo(...P(x, y));
  ctx.closePath();
  const [nx0] = P(642, 0);
  const [nx1] = P(904, 0);
  const ng = ctx.createLinearGradient(nx0, 0, nx1, 0);
  ng.addColorStop(0, `rgba(${C.line}, 0.32)`);
  ng.addColorStop(0.25, `rgba(${C.line}, 0.16)`);
  ng.addColorStop(1, `rgba(${C.line}, 0.24)`);
  ctx.fillStyle = ng;
  ctx.fill();

  // Outline
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = `rgba(${C.line}, 0.95)`;
  outlinePath(ctx, P);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.strokeStyle = `rgba(${C.line}, 0.7)`;
  ctx.beginPath();
  tracePath(ctx, P, NAIL_BED);
  ctx.stroke();

  // Anatomy details (lunula, cuticle, knuckle wrinkles, crease)
  ctx.save();
  ctx.translate(...P(0, 0));
  ctx.scale(s, box.h / FIG_H);
  ctx.lineWidth = 1 / s;
  ctx.strokeStyle = `rgba(${C.line}, 0.75)`;
  for (const d of DETAILS) ctx.stroke(new Path2D(d));
  ctx.restore();

  // Fade the cut end of the finger into the background
  const fadeW = box.w * 0.4;
  const g = ctx.createLinearGradient(box.x, 0, box.x + fadeW, 0);
  g.addColorStop(0, 'rgba(6, 16, 21, 1)');
  g.addColorStop(1, 'rgba(6, 16, 21, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(box.x - 2, box.y, fadeW, box.h);
}

function drawLovibond(ctx, P, s) {
  const [vx, vy] = P(...LM.nailFold);
  const L = 230 * s;
  // Nail (profile / Lovibond) angle, measured through the dorsal side.
  // Limit 176 deg (JAMA 2001); no dip at all reads as 180 deg or more.
  const deg = Math.PI / 180;
  const aProx = Math.atan2(3, -80); // along the proximal fold skin, nearly level
  const aNail = aProx + READING.nailAngle * deg; // clockwise on screen, through the top
  const aFlat = aProx + LIMITS.nailAngle * deg; // published limit

  // 176 deg limit ghost
  ctx.setLineDash([5, 5]);
  ctx.strokeStyle = C.warn;
  ctx.globalAlpha = 0.9;
  ctx.lineWidth = 1.2;
  line(ctx, vx, vy, vx + Math.cos(aFlat) * L * 1.05, vy + Math.sin(aFlat) * L * 1.05);
  ctx.beginPath();
  ctx.arc(vx, vy, 96 * s, aProx, aFlat, false);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;

  // Rays
  ctx.strokeStyle = C.white;
  ctx.lineWidth = 1.3;
  line(ctx, vx, vy, vx + Math.cos(aProx) * L, vy + Math.sin(aProx) * L);
  line(ctx, vx, vy, vx + Math.cos(aNail) * L, vy + Math.sin(aNail) * L);

  // Measured arc (through the top)
  ctx.strokeStyle = `rgba(${C.line}, 1)`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(vx, vy, 62 * s, aProx, aNail, false);
  ctx.stroke();
  // Arc ticks
  ctx.lineWidth = 1;
  for (let i = 0; i <= 16; i++) {
    const a = aProx + READING.nailAngle * deg * (i / 16);
    const r0 = 62 * s;
    const r1 = r0 + (i % 4 === 0 ? 7 : 4);
    line(ctx, vx + Math.cos(a) * r0, vy + Math.sin(a) * r0, vx + Math.cos(a) * r1, vy + Math.sin(a) * r1);
  }

  // Vertex
  ctx.fillStyle = C.white;
  ctx.beginPath();
  ctx.arc(vx, vy, 3, 0, Math.PI * 2);
  ctx.fill();

  // Callouts
  const fs = Math.max(10, Math.round(13 * Math.min(1.2, s * 1.4)));
  tag(ctx, vx - 78 * s, vy - 128 * s, [`∠ ${READING.nailAngle.toFixed(1)}° ± 3°`, 'NAIL ANGLE · EXAMPLE'], C.line, fs, 'right');
  tag(ctx, vx + 70 * s, vy - 168 * s, [`${LIMITS.nailAngle}°`, 'LIMIT · JAMA 2001'], '255, 181, 71', fs, 'left');
}

function drawCalipers(ctx, P, s) {
  const items = [
    { top: LM.dipDorsal, bot: LM.dipVentral, label: 'IPD', sub: 'JOINT DEPTH' },
    { top: LM.nailFold, bot: LM.dpVentral, label: 'DPD', sub: 'NAIL-FOLD DEPTH' },
  ];
  ctx.lineWidth = 1;
  for (const it of items) {
    const [x, y0] = P(...it.top);
    const [, y1] = P(...it.bot);
    ctx.strokeStyle = C.white;
    ctx.setLineDash([3, 3]);
    line(ctx, x, y0 + 6, x, y1 - 6);
    ctx.setLineDash([]);
    line(ctx, x - 6, y0, x + 6, y0);
    line(ctx, x - 6, y1, x + 6, y1);
    // arrowheads
    arrow(ctx, x, y0 + 1, -1);
    arrow(ctx, x, y1 - 1, 1);
    const fs = Math.max(9, Math.round(11 * Math.min(1.2, s * 1.4)));
    ctx.font = `500 ${fs}px ${MONO}`;
    ctx.fillStyle = C.white;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const my = (y0 + y1) / 2;
    ctx.fillText(it.label, x + 8, my - fs * 0.6);
    ctx.fillStyle = C.dim;
    ctx.fillText(it.sub, x + 8, my + fs * 0.6);
  }
  // Ratio chip under the calipers
  const [x0] = P(...LM.dipVentral);
  const [x1, yb] = P(...LM.dpVentral);
  const fs = Math.max(10, Math.round(12 * Math.min(1.2, s * 1.4)));
  tag(ctx, (x0 + x1) / 2 - 40 * s, yb + 70 * s, [`RATIO ${READING.ratio.toFixed(2)}`, `THICKNESS · LIMIT ${LIMITS.ratio.toFixed(1)}`], C.line, fs, 'left');
}

function drawLandmarks(ctx, P) {
  const pts = [
    ['LM-01', LM.dipDorsal],
    ['LM-02', LM.nailFold],
    ['LM-03', LM.tip],
    ['LM-04', LM.pad],
    ['LM-05', LM.dpVentral],
    ['LM-06', LM.dipVentral],
  ];
  ctx.font = `400 9px ${MONO}`;
  ctx.textBaseline = 'bottom';
  ctx.textAlign = 'left';
  for (const [id, p] of pts) {
    const [x, y] = P(...p);
    ctx.strokeStyle = C.white;
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 3.5, y - 3.5, 7, 7);
    ctx.fillStyle = C.dim;
    ctx.fillText(id, x + 7, y - 5);
  }
}

function drawRoi(ctx, P, box) {
  const [x0, y0] = P(330, 150);
  const [x1, y1] = P(985, 535);
  const k = 14;
  ctx.strokeStyle = `rgba(${C.line}, 0.85)`;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  // corner brackets
  ctx.moveTo(x0, y0 + k); ctx.lineTo(x0, y0); ctx.lineTo(x0 + k, y0);
  ctx.moveTo(x1 - k, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y0 + k);
  ctx.moveTo(x1, y1 - k); ctx.lineTo(x1, y1); ctx.lineTo(x1 - k, y1);
  ctx.moveTo(x0 + k, y1); ctx.lineTo(x0, y1); ctx.lineTo(x0, y1 - k);
  ctx.stroke();
  if (box.w < 600) return; // labels collide with the angle callouts at small sizes
  ctx.font = `500 9px ${MONO}`;
  ctx.fillStyle = `rgba(${C.line}, 0.85)`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillText('INDEX FINGER · SIDE VIEW', x0, y1 + 6);
  ctx.textAlign = 'right';
  ctx.fillText('EXAMPLE READING', x1, y1 + 6);
}

function drawReadout(ctx, w, h, box) {
  const lines = [
    ['NAIL', `${READING.nailAngle.toFixed(1)}° · LIMIT ${LIMITS.nailAngle}°`],
    ['TIP', `${READING.fingertipAngle.toFixed(1)}° · LIMIT ${LIMITS.fingertipAngle}°`],
    ['RATIO', `${READING.ratio.toFixed(2)} · LIMIT ${LIMITS.ratio.toFixed(1)}`],
    ['CHECKS', '6 OF 6 PASSED'],
    ['RESULT', 'TYPICAL · EXAMPLE'],
  ];
  const x = w >= 1024 ? box.x + box.w * 0.36 : 16;
  const y = w >= 1024 ? Math.min(h - 120, box.y + box.h + 18) : box.y - 104;
  ctx.font = `400 10px ${MONO}`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  lines.forEach(([k, v], i) => {
    ctx.fillStyle = C.dim;
    ctx.fillText(k.padEnd(9, ' '), x, y + i * 15);
    ctx.fillStyle = k === 'RESULT' ? C.white : `rgba(${C.line}, 0.9)`;
    ctx.fillText(v, x + 70, y + i * 15);
  });
}

/* helpers */
function tracePath(ctx, P, p, continueOnly = false) {
  const [sx, sy] = P(...p.start);
  if (!continueOnly) ctx.moveTo(sx, sy);
  for (const [a, b, c, d, e, f] of p.segs) {
    ctx.bezierCurveTo(...P(a, b), ...P(c, d), ...P(e, f));
  }
}
function line(ctx, x0, y0, x1, y1) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}
function arrow(ctx, x, y, dir) {
  ctx.beginPath();
  ctx.moveTo(x - 3, y - 5 * dir);
  ctx.lineTo(x, y);
  ctx.lineTo(x + 3, y - 5 * dir);
  ctx.stroke();
}
function tag(ctx, x, y, [big, small], rgb, fs, align) {
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  ctx.font = `500 ${fs + 4}px ${MONO}`;
  ctx.fillStyle = `rgba(${rgb}, 1)`;
  ctx.fillText(big, x, y);
  ctx.font = `400 ${Math.max(9, fs - 3)}px ${MONO}`;
  ctx.fillStyle = `rgba(${rgb}, 0.7)`;
  ctx.fillText(small, x, y + fs + 8);
}
function pad(n) {
  return String(n).padStart(4, '0');
}
