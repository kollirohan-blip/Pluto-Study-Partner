/**
 * Side-view index finger, distal half, pointing right.
 * Defined once in a normalized 1000 x 600 space so the light-mode outline (SVG)
 * and the diagnostic layer (canvas texture) line up exactly.
 */
export const FIG_W = 1000;
export const FIG_H = 600;

// Landmarks (normalized space)
export const LM = {
  nailFold: [642, 240], // proximal nail fold: vertex of the Lovibond angle
  tip: [904, 272], // free edge of the nail plate
  dipDorsal: [500, 229], // distal interphalangeal joint, dorsal
  dipVentral: [500, 428], // middle phalanx pad at the DIP joint
  dpVentral: [642, 411], // pad directly below the nail fold
  pad: [938, 344], // fingertip, most distal point
};

// Each path: start point + list of cubic segments [c1x,c1y,c2x,c2y,x,y]
// Middle phalanx -> DIP knuckle -> shallow valley -> cuticle
export const DORSAL = {
  start: [0, 252],
  segs: [
    [150, 246, 320, 230, 450, 228],
    [510, 227, 548, 236, 584, 242],
    [606, 245, 626, 243, 642, 240],
  ],
};

// Nail plate: rises ~17 deg out of the fold, gentle dome, curls to the free edge
export const NAIL_TOP = {
  start: [642, 240],
  segs: [
    [700, 220, 790, 214, 850, 228],
    [882, 236, 900, 252, 904, 270],
  ],
};

// Underside of the plate (nail bed line)
export const NAIL_BED = {
  start: [650, 249],
  segs: [
    [708, 230, 790, 225, 846, 238],
    [874, 245, 890, 258, 894, 276],
  ],
};

// Free edge -> hyponychium -> fingertip pad -> DIP crease -> middle phalanx pad
export const TIP_AND_VENTRAL = {
  start: [904, 270],
  segs: [
    [904, 276, 901, 279, 896, 280],
    [922, 292, 940, 316, 938, 344],
    [936, 378, 906, 404, 858, 414],
    [800, 424, 720, 418, 660, 412],
    [624, 409, 596, 409, 574, 412],
    [562, 407, 552, 406, 543, 412],
    [520, 424, 400, 440, 240, 436],
    [150, 432, 60, 428, 0, 426],
  ],
};

// Fine anatomy for line drawings: lunula, cuticle, knuckle wrinkles, DIP crease
export const DETAILS = [
  'M651 249 Q676 234 702 238',
  'M622 246 Q636 237 656 238',
  'M471 238 q7 -4 14 0 M482 233 q8 -5 16 0 M494 237 q9 -6 18 0',
  'M553 409 q-3 9 -12 12',
];

// Example reading shown on the page (from the app's sample-history screenshots).
// Always labelled "Example" where it appears.
export const READING = {
  nailAngle: 166.8, // profile (Lovibond) angle (shown without ±, as the app does since Dec 9)
  fingertipAngle: 178.2, // hyponychial angle
  ratio: 0.82, // phalangeal depth ratio DPD/IPD
};

// Published limits (Myers & Farquhar, JAMA 2001) and healthy references
export const LIMITS = {
  nailAngle: 176,
  fingertipAngle: 192,
  ratio: 1.0,
  typicalNail: 168, // Bentley 1976 (168.3 ± 3.6)
};

export function pathToSvg(p) {
  let d = `M${p.start[0]} ${p.start[1]}`;
  for (const s of p.segs) d += ` C${s.join(' ')}`;
  return d;
}

const segsToSvg = (p) => p.segs.map((sg) => `C${sg.join(' ')}`).join(' ');
export const FINGER_OUTLINE_D = `M${DORSAL.start.join(' ')} ${segsToSvg(DORSAL)} ${segsToSvg(NAIL_TOP)} ${segsToSvg(TIP_AND_VENTRAL)}`;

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

/** Real app screenshot beside the finger on wide layouts (CSS px, hero space). */
export function phoneBox(w, h) {
  const pw = Math.round(Math.min(w * 0.2, 290, h * 0.33));
  const ph = Math.round(pw * (2000 / 920));
  return { x: w - pw - Math.min(w * 0.06, 90), y: Math.max(96, h * 0.53 - ph / 2), w: pw, h: ph };
}

export function figureBox(w, h) {
  if (w >= 1024) {
    // finger points into the phone: its tip ends just left of the screenshot
    const ph = phoneBox(w, h);
    const bw = Math.min(w * 0.46, 760);
    const bh = bw * (FIG_H / FIG_W);
    return { x: ph.x - bw + bw * 0.02, y: h * 0.67 - bh / 2, w: bw, h: bh };
  }
  const bw = Math.min(w * 1.05, 620);
  const bh = bw * (FIG_H / FIG_W);
  return { x: w - bw + w * 0.04, y: h - bh * MOBILE_FIG_VISIBLE - MOBILE_FIG_GAP, w: bw, h: bh };
}

/** Closed outline polygon (normalized space), finely sampled. */
let OUTLINE = null;
export function outlinePolygon() {
  if (!OUTLINE) {
    OUTLINE = samplePath(DORSAL, 40)
      .concat(samplePath(NAIL_TOP, 40).slice(1))
      .concat(samplePath(TIP_AND_VENTRAL, 40).slice(1));
  }
  return OUTLINE;
}

/**
 * Vertical extent of the finger at x: [top, bottom] from every crossing of the
 * closed outline. Works through the knuckle, the nail and the rounded tip.
 */
export function profileAt(x) {
  const poly = outlinePolygon();
  let top = Infinity, bot = -Infinity;
  for (let i = 0; i < poly.length; i++) {
    const [ax, ay] = poly[i];
    const [bx, by] = poly[(i + 1) % poly.length];
    if ((x < ax) === (x < bx)) continue;
    const t = (x - ax) / (bx - ax || 1e-6);
    const y = ay + (by - ay) * t;
    if (y < top) top = y;
    if (y > bot) bot = y;
  }
  return top === Infinity ? null : [top, bot];
}

/** Nail plate top/bottom at x, or null outside the plate. */
export function nailAt(x) {
  if (x < 646 || x > 902) return null;
  return [yAt(samplePath(NAIL_TOP, 40), x), yAt(samplePath(NAIL_BED, 40), Math.min(x, 894))];
}

export const FINGER_X = [0, 938];
