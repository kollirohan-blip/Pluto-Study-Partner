import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { scrollVelocity } from '../../lib/scroll.js';

const CARDS = [
  {
    key: 'privacy',
    label: 'Privacy',
    title: 'On-device privacy',
    body: 'Photos are analyzed by Apple Vision on your iPhone and stored there. Nothing is uploaded to measure you.',
    stat: '0',
    statLabel: 'photos uploaded',
    tone: 'dark',
  },
  {
    key: 'lovibond',
    label: 'Lovibond angle',
    title: 'Lovibond angle precision',
    body: 'The angle between the proximal nail fold and the nail plate, reported to a tenth of a degree and compared with the 180° threshold.',
    stat: '162.4°',
    statLabel: 'example reading',
    tone: 'paper',
  },
  {
    key: 'ratio',
    label: 'DP/IP ratio',
    title: 'DP/IP depth ratio',
    body: 'Finger depth at the nail fold divided by depth at the last joint. A ratio above 1.0 is the clubbing flag.',
    stat: '0.88',
    statLabel: 'flag above 1.00',
    tone: 'teal',
  },
  {
    key: 'notify',
    label: 'Reminders',
    title: 'Checkup notifications',
    body: 'Choose how often to re-check. Local notifications bring you back on schedule, with no account needed.',
    stat: '14 d',
    statLabel: 'default interval',
    tone: 'ink',
  },
];

const TONES = {
  dark: { bg: '#061015', fg: '#EAF7F5', sub: 'rgba(234,247,245,0.62)', accent: '#5EF2DE', rule: 'rgba(94,242,222,0.2)' },
  paper: { bg: '#FFFFFF', fg: '#0A0F12', sub: 'rgba(10,15,18,0.6)', accent: '#0B7A70', rule: 'rgba(10,15,18,0.12)' },
  teal: { bg: '#CDEBE7', fg: '#08302C', sub: 'rgba(8,48,44,0.68)', accent: '#08302C', rule: 'rgba(8,48,44,0.18)' },
  ink: { bg: '#0A0F12', fg: '#F5F6F6', sub: 'rgba(245,246,246,0.6)', accent: '#FF6B5B', rule: 'rgba(245,246,246,0.16)' },
};

function Visual({ kind, color }) {
  const p = { fill: 'none', stroke: color, strokeWidth: 1.5, vectorEffect: 'non-scaling-stroke' };
  return (
    <svg viewBox="0 0 200 120" className="h-full w-full" aria-hidden="true">
      {kind === 'privacy' && (
        <>
          <rect x="70" y="20" width="60" height="96" rx="12" {...p} />
          <rect x="88" y="52" width="24" height="20" rx="3" {...p} />
          <path d="M92 52 V45 A8 8 0 0 1 108 45 V52" {...p} />
          <path d="M20 60 H60 M140 60 H180" {...p} strokeDasharray="3 4" opacity="0.5" />
          <path d="M170 52 L182 68 M182 52 L170 68" {...p} />
        </>
      )}
      {kind === 'lovibond' && (
        <>
          <path d="M10 80 H100 L190 52" {...p} />
          <path d="M100 80 H195" {...p} strokeDasharray="4 4" opacity="0.5" />
          <path d="M60 80 A40 40 0 0 1 138.2 68.2" {...p} strokeWidth="2.5" />
          <circle cx="100" cy="80" r="3" fill={color} />
        </>
      )}
      {kind === 'ratio' && (
        <>
          <path d="M10 40 C60 34 100 30 130 32 C160 34 185 46 186 62 C186 80 160 86 130 84 C100 82 60 88 10 88" {...p} />
          <path d="M70 31 V86 M130 32 V84" {...p} strokeDasharray="3 3" />
          <path d="M64 31 H76 M64 86 H76 M124 32 H136 M124 84 H136" {...p} />
        </>
      )}
      {kind === 'notify' && (
        <>
          {Array.from({ length: 4 }).map((_, r) =>
            Array.from({ length: 7 }).map((__, c) => (
              <rect
                key={`${r}-${c}`}
                x={18 + c * 24}
                y={14 + r * 24}
                width="18"
                height="18"
                rx="4"
                {...p}
                fill={(r * 7 + c) % 14 === 3 ? color : 'none'}
                opacity={(r * 7 + c) % 14 === 3 ? 1 : 0.45}
              />
            )),
          )}
        </>
      )}
    </svg>
  );
}

export default function GenieFeatures({ reduced }) {
  const root = useRef(null);
  const cards = useRef([]);

  useEffect(() => {
    if (reduced) return undefined;
    scrollVelocity(); // start the tracker
    const state = cards.current.map(() => ({ x: 0, v: 0 }));
    let visible = false;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { rootMargin: '20% 0px' });
    io.observe(root.current);
    const tick = (_t, dms) => {
      if (!visible) return;
      const dt = Math.min(dms / 1000, 1 / 30);
      const vel = scrollVelocity(); // px/s, + when scrolling down
      const vh = window.innerHeight;
      cards.current.forEach((el, i) => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        // Cards farther from screen centre bend more (genie gets sucked toward the edge)
        const centre = (r.top + r.height / 2 - vh / 2) / vh;
        const edge = 0.6 + Math.min(1, Math.abs(centre)) * 0.8;
        const target = gsap.utils.clamp(-1, 1, (vel / 2600) * edge);
        const s = state[i];
        // stiff spring: snaps back crisp with a small overshoot
        s.v += ((target - s.x) * 220 - s.v * 20) * dt;
        s.x += s.v * dt;
        const a = s.x;
        if (Math.abs(a) < 0.0005 && Math.abs(target) < 0.0005) {
          el.style.transform = '';
          return;
        }
        // Scrolling down: pinch the top edge (origin bottom). Up: pinch the bottom.
        const down = a > 0;
        el.style.transformOrigin = down ? '50% 100%' : '50% 0%';
        const tilt = Math.abs(a) * 34;
        el.style.transform = `perspective(900px) rotateX(${down ? tilt : -tilt}deg) scaleY(${1 + Math.abs(a) * 0.12}) scaleX(${1 - Math.abs(a) * 0.05})`;
      });
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      io.disconnect();
    };
  }, [reduced]);

  return (
    <section ref={root} aria-labelledby="genie-title" className="bg-paper px-5 py-24 md:px-10 md:py-36">
      <div className="mx-auto max-w-[1200px]">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink/55">Core features</p>
        <h2 id="genie-title" className="mt-3 max-w-[16ch] text-[clamp(2rem,4.6vw,3.75rem)] font-medium leading-[0.95] tracking-tightest">
          Four things it does, and does carefully.
        </h2>

        <div className="mt-14 flex flex-col gap-8 md:gap-12">
          {CARDS.map((c, i) => {
            const t = TONES[c.tone];
            return (
              <article
                key={c.key}
                ref={(n) => (cards.current[i] = n)}
                className="grid min-h-[56vh] overflow-hidden rounded-[22px] will-change-transform md:grid-cols-[1.1fr_1fr]"
                style={{ background: t.bg, color: t.fg }}
              >
                <div className="flex flex-col justify-between gap-10 p-7 md:p-12">
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em]" style={{ color: t.accent }}>
                    {c.label}
                  </p>
                  <div>
                    <h3 className="max-w-[14ch] text-[clamp(1.9rem,4vw,3.4rem)] font-medium leading-[0.95] tracking-tightest">{c.title}</h3>
                    <p className="mt-5 max-w-[42ch] text-[15px] leading-relaxed md:text-[17px]" style={{ color: t.sub }}>
                      {c.body}
                    </p>
                  </div>
                  <div className="flex items-baseline gap-4 border-t pt-5" style={{ borderColor: t.rule }}>
                    <span className="tabular text-[clamp(2rem,4vw,3rem)] font-medium tracking-[-0.03em]">{c.stat}</span>
                    <span className="font-mono text-[11px] uppercase tracking-[0.14em]" style={{ color: t.sub }}>
                      {c.statLabel}
                    </span>
                  </div>
                </div>
                <div className="flex min-h-[200px] items-center justify-center p-8 md:p-12" style={{ borderLeft: `1px solid ${t.rule}` }}>
                  <div className="aspect-[5/3] w-full max-w-[420px]">
                    <Visual kind={c.key} color={t.accent} />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
