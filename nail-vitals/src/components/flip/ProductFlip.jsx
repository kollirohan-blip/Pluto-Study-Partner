import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useNearViewport } from '../../lib/useNearViewport.js';
import checksShot from '../../assets/screens/09-check-numbers.webp';
import trendShot from '../../assets/screens/03-clubbing-trend.webp';
import reportShot from '../../assets/screens/06-report-card.webp';

gsap.registerPlugin(ScrollTrigger);

const STEPS = [
  {
    key: 'checks',
    eyebrow: 'Retakes, not guesses',
    title: 'Six checks on every photo',
    body: 'Sharp photo, background contrast, finger straight, nail side-on, clear cuticle fold, same finger each time. If one fails, the app tells you why and asks for another photo.',
    shot: checksShot,
    alt: 'Measurement checks: 6 of 6 passed, each with its number and pass rule',
    badges: [
      { text: '6 of 6 passed', pos: 'top-[34%]' },
      { text: 'Each check shows its number', pos: 'top-[46%]' },
      { text: 'Fails → retake, with a reason', pos: 'top-[58%]' },
    ],
    theme: { bg: '#000000', fg: '#F2F7F6', sub: 'rgba(242,247,246,0.62)', badge: 'rgba(86,182,198,0.14)', badgeFg: '#7FD0DC' },
  },
  {
    key: 'uncertainty',
    eyebrow: 'Three readings, not one',
    title: 'One odd photo can’t set your result',
    body: 'Each assessment takes 3 photos and reports the middle reading. You can see all 3 readings and how far apart they were, with the 176° limit marked on your chart.',
    shot: trendShot,
    alt: 'Clubbing trend: latest assessment 166.8°, Typical, 6 of 6 checks passed, under the 176° cut-off',
    badges: [
      { text: 'Latest: 166.8° · Typical', pos: 'top-[34%]' },
      { text: 'Middle of 3 readings', pos: 'top-[46%]' },
      { text: 'Limit 176° marked on the chart', pos: 'top-[58%]' },
    ],
    theme: { bg: '#071316', fg: '#F2F7F6', sub: 'rgba(242,247,246,0.62)', badge: '#16262A', badgeFg: '#F2F7F6' },
  },
  {
    key: 'result',
    eyebrow: 'Agreement before alarm',
    title: 'Plain words, and 2 of 3 signs to agree',
    body: 'Typical: all three signs inside their limits. Measure again: one past its limit, or a reading close to one. Worth discussing with a doctor: 2 of the 3 past. Always a colour, an icon and a word.',
    shot: reportShot,
    alt: 'Result screen: Nothing stood out today, with what to do next and a screening-aid notice',
    badges: [
      { text: 'Nothing stood out today', pos: 'top-[34%]' },
      { text: 'Reminder in 2 weeks', pos: 'top-[46%]' },
      { text: 'Screening aid, not a diagnosis', pos: 'top-[58%]' },
    ],
    theme: { bg: '#0A1A12', fg: '#F2F7F6', sub: 'rgba(242,247,246,0.62)', badge: 'rgba(47,191,113,0.16)', badgeFg: '#5FD497' },
  },
];

const SIGNS = [
  { app: 'Nail angle', clinical: 'Profile (Lovibond) angle', what: 'The angle the nail makes as it leaves the cuticle fold', healthy: '168.3°', healthySrc: 'Bentley et al., The Lancet 1976', limit: '176°' },
  { app: 'Fingertip angle', clinical: 'Hyponychial angle', what: 'Cuticle to joint crease vs cuticle to the nail’s free edge', healthy: '178.9°', healthySrc: 'Husarik et al., Swiss Med Wkly 2002', limit: '192°' },
  { app: 'Thickness ratio', clinical: 'Depth ratio (DPD/IPD)', what: 'Finger thickness at the nail bed vs at the last joint', healthy: 'below 1.0', healthySrc: '', limit: '1.0' },
];

const SOURCES = [
  ['Myers & Farquhar, JAMA 2001;286(3):341–7', 'The three limits, and 3.9 times the odds of lung cancer when the depth ratio is over 1.0'],
  ['Bentley, Moore & Shwachman, Lancet 1976;2:164–7', 'Healthy nail angle 168.3°'],
  ['Husarik et al., Swiss Med Wkly 2002;132:132–8', 'Healthy fingertip angle 178.9°'],
  ['Regan, Tagg & Thomson, Lancet 1967', 'Origin of the hyponychial (fingertip) angle'],
  ['Sarkar et al., Lung India 2012', 'Clubbing and the diseases it can go with'],
];

// Hold on each state, rotate between them
const stepCurve = (x) => {
  const i = Math.min(Math.floor(x), 1);
  const f = x - i;
  const s = Math.min(1, Math.max(0, (f - 0.32) / 0.36));
  return i + s * s * (3 - 2 * s);
};

function loadImages(srcs) {
  return Promise.all(
    srcs.map(
      (src) =>
        new Promise((res, rej) => {
          const img = new Image();
          img.onload = () => res(img);
          img.onerror = rej;
          img.src = src;
        }),
    ),
  );
}

function PhoneStill({ src, alt }) {
  return (
    <div className="mx-auto w-[min(60vw,250px)] rounded-[40px] bg-[#2a2f33] p-[6px] shadow-2xl ring-1 ring-white/10">
      <img src={src} alt={alt} className="block w-full rounded-[34px]" />
    </div>
  );
}

function Sources() {
  return (
    <div className="mx-auto max-w-[1200px] px-5 py-20 md:px-10">
      <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-[#56B6C6]">The science</p>
      <h3 className="mt-3 max-w-[24ch] text-[clamp(1.6rem,3vw,2.4rem)] font-medium leading-tight tracking-[-0.02em]">
        Three published signs, each against its published limit.
      </h3>
      <div className="mt-8 grid gap-px overflow-hidden rounded-[14px] border border-white/10 bg-white/10 md:grid-cols-3">
        {SIGNS.map((s) => (
          <div key={s.app} className="flex flex-col bg-[#0B0F11] p-6">
            <p className="text-[19px] font-medium">{s.app}</p>
            <p className="mt-1 font-mono text-[12px] uppercase tracking-[0.1em] text-[#7FD0DC]">{s.clinical}</p>
            <p className="mt-3 flex-1 text-[14px] leading-relaxed text-white/65">{s.what}</p>
            <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-white/10 pt-4">
              <div>
                <dt className="font-mono text-[12px] uppercase tracking-[0.1em] text-white/55">Healthy average</dt>
                <dd className="tabular mt-1 text-[20px] font-medium">{s.healthy}</dd>
                {s.healthySrc && <dd className="mt-0.5 text-[12px] leading-snug text-white/50">{s.healthySrc}</dd>}
              </div>
              <div>
                <dt className="font-mono text-[12px] uppercase tracking-[0.1em] text-white/55">Limit</dt>
                <dd className="tabular mt-1 text-[20px] font-medium text-[#E3B65A]">{s.limit}</dd>
                <dd className="mt-0.5 text-[12px] leading-snug text-white/50">JAMA 2001</dd>
              </div>
            </dl>
          </div>
        ))}
      </div>
      <p className="mt-6 max-w-[64ch] text-[15px] leading-relaxed text-white/75">
        <span className="font-medium text-white">The 2-of-3 rule:</span> the app suggests a doctor only when
        two signs agree, so one odd reading can’t cause a false alarm on its own. Every limit in the app
        links to the study it comes from.
      </p>
      <p className="mt-12 font-mono text-[12px] uppercase tracking-[0.16em] text-[#56B6C6]">Sources</p>
      <ul className="mt-4 grid gap-px overflow-hidden rounded-[14px] border border-white/10 bg-white/10 md:grid-cols-2">
        {SOURCES.map(([who, what]) => (
          <li key={who} className="bg-[#0B0F11] p-5">
            <p className="text-[15px] font-medium">{who}</p>
            <p className="mt-1 text-[14px] text-white/60">{what}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ProductFlip({ reduced }) {
  const root = useRef(null);
  const pin = useRef(null);
  const host = useRef(null);
  const sceneRef = useRef(null);
  const progress = useRef(0);
  const [state, setState] = useState(0);
  const [ready, setReady] = useState(false);
  const near = useNearViewport(root, '40% 0px');

  useLayoutEffect(() => {
    if (reduced) return undefined;
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: root.current,
        start: 'top top',
        end: '+=200%',
        pin: pin.current,
        scrub: true,
        onUpdate: (self) => {
          progress.current = self.progress;
          sceneRef.current?.setTarget(stepCurve(self.progress * 2) * Math.PI * 2);
          if (!sceneRef.current) setState(Math.round(self.progress * 2));
        },
      });
    }, root);
    return () => ctx.revert();
  }, [reduced]);

  useEffect(() => {
    if (reduced || !near || !host.current) return undefined;
    let scene;
    let alive = true;
    let tick;
    let ro;
    Promise.all([import('../../lib/phoneScene.js'), loadImages(STEPS.map((s) => s.shot))])
      .then(([{ PhoneScene }, imgs]) => {
        if (!alive) return;
        scene = new PhoneScene({ container: host.current, screens: imgs, onState: setState });
        sceneRef.current = scene;
        const t = stepCurve(progress.current * 2) * Math.PI * 2;
        scene.rot = t;
        scene.setTarget(t);
        tick = (_t, d) => scene.tick(d / 1000);
        gsap.ticker.add(tick);
        ro = new ResizeObserver(() => scene.resize());
        ro.observe(host.current);
        setReady(true);
      })
      .catch((e) => console.warn('[NailVitals] phone scene unavailable', e));
    return () => {
      alive = false;
      if (tick) gsap.ticker.remove(tick);
      ro?.disconnect();
      scene?.dispose();
      sceneRef.current = null;
      setReady(false);
    };
  }, [near, reduced]);

  if (reduced) {
    return (
      <section id="trust" aria-labelledby="trust-title" className="bg-black text-[#F2F7F6]">
        <div className="mx-auto max-w-[1200px] px-5 pt-24 md:px-10">
          <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-[#56B6C6]">Built to be trusted</p>
          <h2 id="trust-title" className="mt-3 max-w-[18ch] text-[clamp(2rem,4.4vw,3.5rem)] font-medium leading-[0.95] tracking-tightest">
            It won&apos;t guess, and it shows its readings.
          </h2>
          <div className="mt-14 grid gap-14 md:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.key}>
                <PhoneStill src={s.shot} alt={s.alt} />
                <p className="mt-8 font-mono text-[12px] uppercase tracking-[0.16em] text-[#56B6C6]">{s.eyebrow}</p>
                <h3 className="mt-2 text-2xl font-medium tracking-[-0.02em]">{s.title}</h3>
                <p className="mt-2 text-white/65">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
        <Sources />
      </section>
    );
  }

  const theme = STEPS[state].theme;
  return (
    <section id="trust" ref={root} aria-labelledby="trust-title" className="relative bg-black text-[#F2F7F6]">
      <div
        ref={pin}
        className="relative h-[100svh] w-full overflow-hidden transition-colors duration-700"
        style={{ backgroundColor: theme.bg, color: theme.fg }}
      >
        <div ref={host} className="absolute inset-0" />
        {!ready && (
          <div className="absolute inset-0 flex items-center justify-center pt-24 md:pt-0">
            <PhoneStill src={STEPS[state].shot} alt="" />
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 top-0 mx-auto max-w-[1440px] px-5 pt-24 md:px-10 md:pt-[18vh]">
          <div className="max-w-[360px]" aria-live="polite">
            <p className="font-mono text-[12px] uppercase tracking-[0.16em]" style={{ color: theme.sub }}>
              Built to be trusted · {STEPS[state].eyebrow}
            </p>
            <h2 id="trust-title" key={state} className="mt-3 animate-[nvIn_.6s_ease-out] text-[clamp(1.8rem,3.4vw,2.9rem)] font-medium leading-[0.98] tracking-tightest">
              {STEPS[state].title}
            </h2>
            <p className="mt-3 text-[14px] leading-relaxed md:mt-4 md:text-[15px]" style={{ color: theme.sub }}>
              {STEPS[state].body}
            </p>
            <p className="sr-only">{STEPS[state].alt}</p>
          </div>
        </div>

        <ol className="absolute bottom-8 left-1/2 flex -translate-x-1/2 gap-3" aria-hidden="true">
          {STEPS.map((s, i) => (
            <li
              key={s.key}
              className="h-1 rounded-full transition-all duration-500"
              style={{ width: i === state ? 36 : 12, background: theme.fg, opacity: i === state ? 0.9 : 0.25 }}
            />
          ))}
        </ol>

        {STEPS.map((s, i) =>
          s.badges.map((b, j) => (
            <span
              key={`${s.key}-${j}`}
              aria-hidden="true"
              className={`absolute ${b.pos} left-[calc(50%+19vh)] hidden whitespace-nowrap rounded-full px-4 py-2 font-mono text-[12px] tracking-[0.06em] shadow-[0_10px_30px_-12px_rgba(0,0,0,0.35)] transition-all duration-500 lg:block`}
              style={{
                background: theme.badge,
                color: theme.badgeFg,
                opacity: i === state ? 1 : 0,
                transform: `translateY(${i === state ? 0 : 14}px) scale(${i === state ? 1 : 0.94})`,
                transitionDelay: i === state ? `${120 + j * 90}ms` : '0ms',
              }}
            >
              {b.text}
            </span>
          )),
        )}
      </div>
      <Sources />
    </section>
  );
}
