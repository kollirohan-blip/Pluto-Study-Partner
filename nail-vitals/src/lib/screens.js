import { DORSAL, NAIL_TOP, NAIL_BED, TIP_AND_VENTRAL, READING } from './fingerGeometry.js';
import { drawDiagnostic } from './drawDiagnostic.js';

const SANS = '"Inter Tight Variable", system-ui, sans-serif';
const MONO = '"IBM Plex Mono", ui-monospace, monospace';
export const TOK = {
  paper: '#F5F6F6',
  ink: '#0A0F12',
  scope: '#061015',
  teal: '#12B5A6',
  line: '#5EF2DE',
  warn: '#FFB547',
  coral: '#FF6B5B',
  mute: '#6B757C',
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function finger(ctx, ox, oy, s, stroke, width = 3) {
  const P = (x, y) => [ox + x * s, oy + y * s];
  const trace = (p, cont) => {
    if (!cont) ctx.moveTo(...P(...p.start));
    for (const [a, b, c, d, e, f] of p.segs) ctx.bezierCurveTo(...P(a, b), ...P(c, d), ...P(e, f));
  };
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.beginPath();
  trace(DORSAL);
  trace(NAIL_TOP, true);
  trace(TIP_AND_VENTRAL, true);
  ctx.stroke();
  ctx.lineWidth = width * 0.6;
  ctx.beginPath();
  trace(NAIL_BED);
  ctx.stroke();
  return P;
}

function statusBar(ctx, W, color) {
  ctx.fillStyle = color;
  ctx.font = `600 30px ${SANS}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('9:41', 70, 72);
  ctx.textAlign = 'right';
  ctx.font = `500 24px ${MONO}`;
  ctx.fillText('100%', W - 70, 72);
  // island
  ctx.fillStyle = '#000';
  rr(ctx, W / 2 - 95, 40, 190, 58, 29);
  ctx.fill();
}

/** Phone screen textures: 0 alignment guide, 1 measurement readout, 2 trends + alerts. */
export function drawPhoneScreen(state, W = 600, H = 1300) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  ctx.save();
  rr(ctx, 0, 0, W, H, 78);
  ctx.clip();

  if (state === 0) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#1A2226');
    g.addColorStop(1, '#0B1013');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    statusBar(ctx, W, '#EAF7F5');
    // viewfinder grid
    ctx.strokeStyle = 'rgba(234,247,245,0.12)';
    ctx.lineWidth = 1.5;
    for (let i = 1; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo((W * i) / 3, 160);
      ctx.lineTo((W * i) / 3, H - 300);
      ctx.moveTo(0, 160 + ((H - 460) * i) / 3);
      ctx.lineTo(W, 160 + ((H - 460) * i) / 3);
      ctx.stroke();
    }
    ctx.fillStyle = '#EAF7F5';
    ctx.font = `600 40px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText('Side view', W / 2, 200);
    ctx.font = `400 24px ${SANS}`;
    ctx.fillStyle = 'rgba(234,247,245,0.65)';
    ctx.fillText('Rest your index finger level with the guide', W / 2, 245);
    // guide
    const P = finger(ctx, -40, 470, 0.66, 'rgba(94,242,222,0.95)', 4);
    ctx.setLineDash([14, 12]);
    ctx.strokeStyle = 'rgba(255,181,71,0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(40, P(0, 345)[1]);
    ctx.lineTo(W - 40, P(0, 345)[1]);
    ctx.stroke();
    ctx.setLineDash([]);
    // corner brackets
    ctx.strokeStyle = '#EAF7F5';
    ctx.lineWidth = 4;
    const bx = 60, by = 520, bw = W - 120, bh = 380, k = 40;
    ctx.beginPath();
    ctx.moveTo(bx, by + k); ctx.lineTo(bx, by); ctx.lineTo(bx + k, by);
    ctx.moveTo(bx + bw - k, by); ctx.lineTo(bx + bw, by); ctx.lineTo(bx + bw, by + k);
    ctx.moveTo(bx + bw, by + bh - k); ctx.lineTo(bx + bw, by + bh); ctx.lineTo(bx + bw - k, by + bh);
    ctx.moveTo(bx + k, by + bh); ctx.lineTo(bx, by + bh); ctx.lineTo(bx, by + bh - k);
    ctx.stroke();
    // level pill
    ctx.fillStyle = 'rgba(94,242,222,0.16)';
    rr(ctx, W / 2 - 150, 960, 300, 64, 32);
    ctx.fill();
    ctx.fillStyle = TOK.line;
    ctx.font = `500 26px ${MONO}`;
    ctx.fillText('LEVEL 0.4° · HOLD', W / 2, 993);
    // shutter
    ctx.strokeStyle = '#EAF7F5';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(W / 2, H - 170, 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#EAF7F5';
    ctx.beginPath();
    ctx.arc(W / 2, H - 170, 50, 0, Math.PI * 2);
    ctx.fill();
  } else if (state === 1) {
    ctx.fillStyle = TOK.paper;
    ctx.fillRect(0, 0, W, H);
    statusBar(ctx, W, TOK.ink);
    ctx.textAlign = 'left';
    ctx.fillStyle = TOK.mute;
    ctx.font = `500 22px ${MONO}`;
    ctx.fillText('RESULT · RIGHT INDEX', 60, 190);
    ctx.fillStyle = TOK.ink;
    ctx.font = `600 52px ${SANS}`;
    ctx.fillText('Measurement', 60, 250);
    // gauge
    const cx = W / 2, cy = 640, R = 210;
    const a0 = Math.PI * 0.8, a1 = Math.PI * 2.2;
    const map = (deg) => a0 + ((deg - 140) / 60) * (a1 - a0);
    ctx.lineCap = 'round';
    ctx.lineWidth = 26;
    ctx.strokeStyle = '#E2E6E7';
    ctx.beginPath(); ctx.arc(cx, cy, R, a0, a1); ctx.stroke();
    ctx.strokeStyle = TOK.teal;
    ctx.beginPath(); ctx.arc(cx, cy, R, a0, map(READING.lovibond)); ctx.stroke();
    // threshold tick at 180
    const at = map(180);
    ctx.lineCap = 'butt';
    ctx.strokeStyle = TOK.warn;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(at) * (R - 30), cy + Math.sin(at) * (R - 30));
    ctx.lineTo(cx + Math.cos(at) * (R + 30), cy + Math.sin(at) * (R + 30));
    ctx.stroke();
    ctx.fillStyle = TOK.warn;
    ctx.font = `500 20px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText('180°', cx + Math.cos(at) * (R + 62), cy + Math.sin(at) * (R + 62));
    ctx.fillStyle = TOK.ink;
    ctx.font = `600 104px ${SANS}`;
    ctx.fillText(`${READING.lovibond.toFixed(1)}°`, cx, cy + 20);
    ctx.fillStyle = TOK.mute;
    ctx.font = `500 22px ${MONO}`;
    ctx.fillText('LOVIBOND ANGLE', cx, cy + 70);
    // ratio bar
    const y = 960;
    ctx.textAlign = 'left';
    ctx.fillStyle = TOK.ink;
    ctx.font = `600 34px ${SANS}`;
    ctx.fillText('DP/IP ratio', 60, y);
    ctx.textAlign = 'right';
    ctx.fillText(READING.ratio.toFixed(2), W - 60, y);
    ctx.fillStyle = '#E2E6E7';
    rr(ctx, 60, y + 30, W - 120, 18, 9); ctx.fill();
    ctx.fillStyle = TOK.teal;
    rr(ctx, 60, y + 30, (W - 120) * (READING.ratio / 1.25), 18, 9); ctx.fill();
    ctx.fillStyle = TOK.warn;
    ctx.fillRect(60 + (W - 120) * (1 / 1.25) - 2, y + 20, 4, 38);
    // status
    ctx.fillStyle = 'rgba(18,181,166,0.12)';
    rr(ctx, 60, 1080, W - 120, 110, 28); ctx.fill();
    ctx.fillStyle = '#0B7A70';
    ctx.textAlign = 'left';
    ctx.font = `600 30px ${SANS}`;
    ctx.fillText('Within typical range', 100, 1125);
    ctx.font = `400 22px ${SANS}`;
    ctx.fillText('Screening only. Not a diagnosis.', 100, 1162);
  } else {
    ctx.fillStyle = '#EEF5F4';
    ctx.fillRect(0, 0, W, H);
    statusBar(ctx, W, TOK.ink);
    ctx.textAlign = 'left';
    ctx.fillStyle = TOK.mute;
    ctx.font = `500 22px ${MONO}`;
    ctx.fillText('LAST 8 CHECKUPS', 60, 190);
    ctx.fillStyle = TOK.ink;
    ctx.font = `600 52px ${SANS}`;
    ctx.fillText('Trend', 60, 250);
    // chart
    const x0 = 60, x1 = W - 60, y0 = 320, y1 = 700;
    const vy = (v) => y1 - ((v - 150) / 40) * (y1 - y0);
    ctx.strokeStyle = 'rgba(10,15,18,0.08)';
    ctx.lineWidth = 1.5;
    for (let v = 150; v <= 190; v += 10) {
      ctx.beginPath(); ctx.moveTo(x0, vy(v)); ctx.lineTo(x1, vy(v)); ctx.stroke();
      ctx.fillStyle = TOK.mute;
      ctx.font = `400 18px ${MONO}`;
      ctx.fillText(`${v}°`, x0, vy(v) - 8);
    }
    ctx.setLineDash([10, 8]);
    ctx.strokeStyle = TOK.warn;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x0, vy(180)); ctx.lineTo(x1, vy(180)); ctx.stroke();
    ctx.setLineDash([]);
    const data = [160.8, 161.5, 160.2, 162.0, 161.1, 162.9, 161.8, 162.4];
    const px = (i) => x0 + 40 + (i / (data.length - 1)) * (x1 - x0 - 60);
    const grd = ctx.createLinearGradient(0, y0, 0, y1);
    grd.addColorStop(0, 'rgba(18,181,166,0.25)');
    grd.addColorStop(1, 'rgba(18,181,166,0)');
    ctx.beginPath();
    data.forEach((v, i) => (i ? ctx.lineTo(px(i), vy(v)) : ctx.moveTo(px(i), vy(v))));
    ctx.lineTo(px(data.length - 1), y1); ctx.lineTo(px(0), y1); ctx.closePath();
    ctx.fillStyle = grd; ctx.fill();
    ctx.beginPath();
    data.forEach((v, i) => (i ? ctx.lineTo(px(i), vy(v)) : ctx.moveTo(px(i), vy(v))));
    ctx.strokeStyle = TOK.teal; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = TOK.teal;
    ctx.beginPath(); ctx.arc(px(7), vy(data[7]), 11, 0, Math.PI * 2); ctx.fill();
    // notification card
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = 'rgba(10,15,18,0.12)';
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 10;
    rr(ctx, 50, 800, W - 100, 170, 34); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = TOK.coral;
    rr(ctx, 85, 840, 64, 64, 16); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillRect(112, 852, 10, 40); ctx.fillRect(97, 867, 40, 10);
    ctx.fillStyle = TOK.ink;
    ctx.font = `600 30px ${SANS}`;
    ctx.fillText('Checkup due', 175, 865);
    ctx.fillStyle = TOK.mute;
    ctx.font = `400 23px ${SANS}`;
    ctx.fillText('Monday 9:00 · 14 days since last scan', 175, 905);
    // list rows
    const rows = [['Nov 16', '162.4°', '0.88'], ['Nov 02', '161.8°', '0.87'], ['Oct 19', '162.9°', '0.89']];
    rows.forEach(([d, a, r], i) => {
      const y = 1040 + i * 72;
      ctx.fillStyle = TOK.ink;
      ctx.font = `500 26px ${SANS}`;
      ctx.fillText(d, 60, y);
      ctx.font = `500 24px ${MONO}`;
      ctx.textAlign = 'right';
      ctx.fillText(a, W - 200, y);
      ctx.fillStyle = TOK.mute;
      ctx.fillText(r, W - 60, y);
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(10,15,18,0.08)';
      ctx.fillRect(60, y + 28, W - 120, 2);
    });
  }
  ctx.restore();
  return c;
}

/** Wide panels for the tunnel walls. */
export function drawPanel(kind, W = 1024, H = 576) {
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  if (kind === 'diagnostic') {
    drawDiagnostic(c, W, H, 1);
    return c;
  }
  c.width = W;
  c.height = H;
  const dark = kind !== 'reference';
  ctx.fillStyle = dark ? TOK.scope : TOK.paper;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = dark ? 'rgba(94,242,222,0.08)' : 'rgba(10,15,18,0.06)';
  ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 32) { ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, H); ctx.stroke(); }
  for (let y = 0; y < H; y += 32) { ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); ctx.stroke(); }
  const fg = dark ? '#EAF7F5' : TOK.ink;
  const sub = dark ? 'rgba(94,242,222,0.7)' : TOK.mute;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = sub;
  ctx.font = `500 18px ${MONO}`;

  if (kind === 'angle') {
    ctx.fillText('LOVIBOND ANGLE · NORMAL VS CLUBBED', 48, 60);
    const draw = (ox, deg, label, col) => {
      const vx = ox, vy = 330, L = 170;
      const aP = Math.PI + 0.05;
      const aN = aP + (deg * Math.PI) / 180;
      ctx.strokeStyle = fg; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(vx + Math.cos(aP) * L, vy + Math.sin(aP) * L); ctx.lineTo(vx, vy);
      ctx.lineTo(vx + Math.cos(aN) * L, vy + Math.sin(aN) * L); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(vx, vy, 70, aP, aN); ctx.stroke();
      ctx.fillStyle = col; ctx.font = `600 54px ${SANS}`; ctx.textAlign = 'center';
      ctx.fillText(`${deg}°`, vx, vy + 120);
      ctx.fillStyle = sub; ctx.font = `500 18px ${MONO}`;
      ctx.fillText(label, vx, vy + 160);
    };
    draw(290, 160, 'TYPICAL', TOK.line);
    draw(740, 190, 'CLUBBING ≥ 180°', TOK.warn);
  } else if (kind === 'ratio') {
    ctx.fillText('DP/IP DEPTH RATIO', 48, 60);
    finger(ctx, 40, 50, 0.9, 'rgba(94,242,222,0.9)', 3);
    ctx.strokeStyle = fg; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
    for (const [x, a, b] of [[520, 232, 448], [700, 228, 417]]) {
      ctx.beginPath(); ctx.moveTo(40 + x * 0.9, 50 + a * 0.9); ctx.lineTo(40 + x * 0.9, 50 + b * 0.9); ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.fillStyle = fg; ctx.font = `600 64px ${SANS}`;
    ctx.fillText('0.88', 48, H - 50);
    ctx.fillStyle = sub; ctx.font = `500 18px ${MONO}`;
    ctx.fillText('FLAG ABOVE 1.00', 230, H - 62);
  } else if (kind === 'metric') {
    ctx.fillText('SCREENING METRICS', 48, 60);
    const items = [['162.4°', 'LOVIBOND'], ['0.88', 'DP/IP'], ['14 d', 'NEXT CHECK'], ['ON-DEVICE', 'PROCESSING']];
    items.forEach(([v, l], i) => {
      const x = 48 + (i % 2) * 480, y = 200 + Math.floor(i / 2) * 200;
      ctx.fillStyle = fg; ctx.font = `600 76px ${SANS}`; ctx.fillText(v, x, y);
      ctx.fillStyle = sub; ctx.font = `500 18px ${MONO}`; ctx.fillText(l, x, y + 40);
    });
  } else if (kind === 'reference') {
    ctx.fillText('CLINICAL REFERENCE', 48, 60);
    ctx.fillStyle = fg; ctx.font = `600 48px ${SANS}`;
    ['Digital clubbing is a physical', 'sign, not a disease. It can', 'accompany heart, lung and', 'gut conditions.'].forEach((l, i) =>
      ctx.fillText(l, 48, 150 + i * 62));
    ctx.fillStyle = TOK.mute; ctx.font = `400 22px ${SANS}`;
    ctx.fillText('Nail Vitals screens. A clinician diagnoses.', 48, H - 60);
  } else if (kind === 'screen') {
    ctx.fillText('APP · CAPTURE → RESULT → TREND', 48, 60);
    [0, 1, 2].forEach((s, i) => {
      const scr = drawPhoneScreen(s, 600, 1300);
      ctx.drawImage(scr, 90 + i * 300, 90, 210, 455);
    });
  }
  return c;
}
