/**
 * Side-view index finger, distal half, pointing right.
 * Defined once in a normalized 1000 x 600 space so the light-mode outline (SVG)
 * and the diagnostic layer (canvas texture) line up exactly.
 */
export const FIG_W = 1000;
export const FIG_H = 600;

// Landmarks (normalized space)
export const LM = {
  nailFold: [700, 228], // proximal nail fold: vertex of the Lovibond angle
  tip: [905, 292], // free edge of the nail plate
  dipDorsal: [520, 232], // distal interphalangeal joint, dorsal
  dipVentral: [520, 448], // DIP crease, ventral
  dpVentral: [700, 417], // pad directly below the nail fold
  pad: [940, 372],
};

// Each path: start point + list of cubic segments [c1x,c1y,c2x,c2y,x,y]
export const DORSAL = {
  start: [0, 250],
  segs: [
    [200, 238, 380, 226, 520, 232],
    [600, 222, 664, 220, 700, 228],
  ],
};

export const NAIL_TOP = {
  start: [700, 228],
  segs: [[760, 213, 862, 226, 905, 292]],
};

export const NAIL_BED = {
  start: [700, 240],
  segs: [[758, 225, 850, 238, 893, 300]],
};

export const TIP_AND_VENTRAL = {
  start: [905, 292],
  segs: [
    [940, 312, 952, 362, 928, 396],
    [890, 425, 820, 422, 740, 418],
    [640, 414, 580, 440, 520, 448],
    [380, 452, 200, 446, 0, 440],
  ],
};

// Display values for the callouts (illustrative within-range reading)
export const READING = {
  lovibond: 162.4,
  dpd: 13.6,
  ipd: 15.5,
  ratio: 0.88,
};

export function pathToSvg(p) {
  let d = `M${p.start[0]} ${p.start[1]}`;
  for (const s of p.segs) d += ` C${s.join(' ')}`;
  return d;
}

export const FINGER_OUTLINE_D = `${pathToSvg(DORSAL)} ${pathToSvg(NAIL_TOP).replace('M700 228', '')} ${pathToSvg(
  TIP_AND_VENTRAL,
).replace('M905 292', '')}`;

function cubic(p0, c1, c2, p1, t) {
  const mt = 1 - t;
  return (
    mt * mt * mt * p0 + 3 * mt * mt * t * c1 + 3 * mt * t * t * c2 + t * t * t * p1
  );
}

/** Densely sample a path into [x,y] points. */
export function samplePath(p, perSeg = 48) {
  const pts = [p.start.slice()];
  let [x0, y0] = p.start;
  for (const [c1x, c1y, c2x, c2y, x1, y1] of p.segs) {
    for (let i = 1; i <= perSeg; i++) {
      const t = i / perSeg;
      pts.push([cubic(x0, c1x, c2x, x1, t), cubic(y0, c1y, c2y, y1, t)]);
    }
    x0 = x1;
    y0 = y1;
  }
  return pts;
}

/** y at a given x by linear lookup over a sampled, x-monotonic polyline. */
export function yAt(pts, x) {
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    if ((x >= ax && x <= bx) || (x <= ax && x >= bx)) {
      const t = bx === ax ? 0 : (x - ax) / (bx - ax);
      return ay + (by - ay) * t;
    }
  }
  return pts[pts.length - 1][1];
}

/**
 * Where the figure sits inside the hero (CSS px). Shared by the SVG outline and
 * the diagnostic canvas so both layers register to the same pixels.
 */
export const MOBILE_FIG_GAP = 24;
// Lower part of the figure box is empty below the ROI; let it hang past the hero edge
export const MOBILE_FIG_VISIBLE = 0.88;

export function figureBox(w, h) {
  if (w >= 1024) {
    const bw = Math.min(w * 0.54, h * 1.25, 980);
    const bh = bw * (FIG_H / FIG_W);
    return { x: w - bw - w * 0.025, y: h * 0.58 - bh / 2, w: bw, h: bh };
  }
  const bw = Math.min(w * 1.05, 620);
  const bh = bw * (FIG_H / FIG_W);
  return { x: w - bw + w * 0.04, y: h - bh * MOBILE_FIG_VISIBLE - MOBILE_FIG_GAP, w: bw, h: bh };
}
