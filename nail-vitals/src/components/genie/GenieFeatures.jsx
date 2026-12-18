import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { scrollVelocity } from '../../lib/scroll.js';

const CARDS = [
  {
    key: 'beta',
    label: 'Beta · try it today',
    title: 'Two more signs you can try now',
    body: 'Terry’s / half-and-half nails (a pale nail with a band at the tip, which can go with liver, heart and kidney disease) and the Schamroth window test. Beta tests don’t affect your result.',
    stat: '2',
    statLabel: 'beta tests',
    tone: 'dark',
  },
  {
    key: 'testing',
    label: 'In development',
    title: 'Four more nail signs',
    body: 'Spoon nails, pallor, cyanosis and capillary refill time. A new sign is shown only after it passes a written accuracy test.',
    stat: '4',
    statLabel: 'signs in development',
    tone: 'teal',
  },
  {
    key: 'coming',
    label: 'Coming',
    title: 'For your doctor, and for the evidence',
    body: 'Clinical testing on people with clubbing, alongside a doctor. A doctor-ready PDF, the measured lines drawn on your own photo, and a free release on the App Store.',
    stat: 'Next',
    statLabel: 'on the roadmap',
    tone: 'paper',
  },
];

// Kit rule: be fair, never "first" or "only"
const RELATED = [
  ['Wang et al., Int J Med Sci 2026', 'AI grading of the nail angle from smartphone images.'],
  ['Hsu 2024; Fuletra & Ved 2023', 'Nail-angle prototypes that need extra hardware.'],
  ['Bentley 1976; Husarik 2002', 'Research measurement setups, not apps.'],
];

const TONES = {
  // app dark-mode surfaces: teal for shape, indigo for colour signs, graphite
  dark: { bg: '#0E1A1D', fg: '#F2F7F6', sub: 'rgba(242,247,246,0.62)', accent: '#56B6C6', rule: 'rgba(86,182,198,0.22)' },
  teal: { bg: '#141533', fg: '#F2F7F6', sub: 'rgba(242,247,246,0.64)', accent: '#8B8DF7', rule: 'rgba(139,141,247,0.25)' },
  paper: { bg: '#16191B', fg: '#F2F7F6', sub: 'rgba(242,247,246,0.6)', accent: '#E07A9C', rule: 'rgba(255,255,255,0.12)' },
};

function Visual({ kind, color }) {
  const p = { fill: 'none', stroke: color, strokeWidth: 1.5, vectorEffect: 'non-scaling-stroke' };
  return (
    <svg viewBox="0 0 200 120" className="h-full w-full" aria-hidden="true">
      {kind === 'beta' && (
        <>
          {/* nail from above, half-and-half split */}
          <path d="M70 108 V40 C70 18 130 18 130 40 V108" {...p} />
          <path d="M74 70 H126" {...p} strokeDasharray="4 4" />
          <rect x="74" y="70" width="52" height="36" fill={color} opacity="0.18" />
          {/* Schamroth window: two nails back to back */}
          <path d="M150 30 C170 40 170 80 150 90 M190 30 C170 40 170 80 190 90" {...p} opacity="0.7" />
        </>
      )}
      {kind === 'testing' && (
        <>
          {['Spoon nails', 'Pallor', 'Cyanosis', 'Capillary refill'].map((t, i) => (
            <g key={t}>
              <circle cx="30" cy={20 + i * 26} r="6" {...p} />
              <path d={`M48 ${20 + i * 26} H${120 + i * 12}`} {...p} opacity="0.5" />
              <path d={`M48 ${20 + i * 26} H${70 + i * 18}`} {...p} strokeWidth="3" />
            </g>
          ))}
        </>
      )}
      {kind === 'coming' && (
        <>
          <path d="M60 10 H120 L140 30 V110 H60 Z" {...p} />
          <path d="M120 10 V30 H140" {...p} />
          <path d="M72 50 H128 M72 64 H128 M72 78 H110" {...p} opacity="0.6" />
          <path d="M72 96 L90 90 L104 94 L126 84" {...p} strokeWidth="2" />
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
    <section id="next" ref={root} aria-labelledby="genie-title" className="bg-black px-5 py-24 text-[#F2F7F6] md:px-10 md:py-36">
      <div className="mx-auto max-w-[1200px]">
        <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-[#56B6C6]">What’s next</p>
        <h2 id="genie-title" className="mt-3 max-w-[16ch] text-[clamp(2rem,4.6vw,3.75rem)] font-medium leading-[0.95] tracking-tightest">
          More nail signs, one at a time.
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
                  <p className="font-mono text-[12px] uppercase tracking-[0.16em]" style={{ color: t.accent }}>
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
                    <span className="font-mono text-[12px] uppercase tracking-[0.14em]" style={{ color: t.sub }}>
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

        <div className="mt-20 grid gap-10 border-t border-white/10 pt-12 lg:grid-cols-[1fr_1.3fr]">
          <div>
            <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-[#56B6C6]">Related work</p>
            <h3 className="mt-3 max-w-[18ch] text-[clamp(1.6rem,3vw,2.4rem)] font-medium leading-tight tracking-[-0.02em]">
              Others have measured the nail angle too.
            </h3>
          </div>
          <div>
            <ul className="divide-y divide-white/10 border-y border-white/10">
              {RELATED.map(([who, what]) => (
                <li key={who} className="grid gap-1 py-4 md:grid-cols-[14rem_1fr] md:gap-6">
                  <p className="text-[15px] font-medium">{who}</p>
                  <p className="text-[15px] leading-relaxed text-white/65">{what}</p>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-[16px] leading-relaxed text-white/80">
              <span className="font-medium text-white">What Nail Vitals adds:</span> the three published signs
              measured against their published limits, quality checks that refuse bad photos, its reasoning on
              screen, a doctor-ready FHIR export, and no extra hardware.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
