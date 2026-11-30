import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { drawPhoneScreen } from '../../lib/screens.js';
import { useNearViewport } from '../../lib/useNearViewport.js';

gsap.registerPlugin(ScrollTrigger);

const STEPS = [
  {
    key: 'align',
    eyebrow: 'Step 1 · Capture',
    title: 'Live side-view alignment',
    body: 'An on-screen guide levels your finger in profile and waits for a steady frame before it captures.',
    badges: [
      { text: 'LEVEL 0.4°', pos: 'left-[6%] top-[30%] md:left-[30%]' },
      { text: 'Finger detected', pos: 'right-[6%] top-[48%] md:right-[29%]' },
      { text: 'Auto-capture when steady', pos: 'left-[8%] bottom-[22%] md:left-[31%]' },
    ],
    theme: { bg: '#0B1013', fg: '#EAF7F5', sub: 'rgba(234,247,245,0.62)', badge: 'rgba(94,242,222,0.12)', badgeFg: '#5EF2DE' },
  },
  {
    key: 'measure',
    eyebrow: 'Step 2 · Measure',
    title: 'Angle and ratio readout',
    body: 'Lovibond angle against the 180° threshold, and DP/IP depth ratio against 1.0, with a plain-language result.',
    badges: [
      { text: '∠ 162.4°', pos: 'left-[6%] top-[28%] md:left-[30%]' },
      { text: 'DP/IP 0.88', pos: 'right-[6%] top-[44%] md:right-[29%]' },
      { text: 'Within typical range', pos: 'right-[8%] bottom-[22%] md:right-[30%]' },
    ],
    theme: { bg: '#F5F6F6', fg: '#0A0F12', sub: 'rgba(10,15,18,0.62)', badge: '#FFFFFF', badgeFg: '#0A0F12' },
  },
  {
    key: 'trend',
    eyebrow: 'Step 3 · Follow up',
    title: 'Trend history and checkup alerts',
    body: 'Every scan is kept on your phone. Scheduled reminders bring you back, and the chart shows how the numbers move.',
    badges: [
      { text: '8 scans · 16 weeks', pos: 'left-[6%] top-[30%] md:left-[30%]' },
      { text: 'Checkup due Monday', pos: 'right-[6%] top-[52%] md:right-[29%]' },
      { text: 'Stored on device', pos: 'left-[8%] bottom-[22%] md:left-[31%]' },
    ],
    theme: { bg: '#E6F1EF', fg: '#0A0F12', sub: 'rgba(10,15,18,0.62)', badge: '#FFFFFF', badgeFg: '#0B7A70' },
  },
];

// Hold on each state, rotate between them
const stepCurve = (x) => {
  const i = Math.min(Math.floor(x), 1);
  const f = x - i;
  const s = Math.min(1, Math.max(0, (f - 0.2) / 0.6));
  return i + s * s * (3 - 2 * s);
};

function PhoneFallback({ src, label }) {
  return (
    <div className="relative mx-auto aspect-[3/6.2] w-[min(52vw,240px)] rounded-[38px] bg-[#22272b] p-[6px] shadow-2xl">
      <img src={src} alt={label} className="h-full w-full rounded-[32px] object-cover" />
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
  const near = useNearViewport(root, '40% 0px');
  const screens = useMemo(() => [0, 1, 2].map((i) => drawPhoneScreen(i)), []);
  const stills = useMemo(() => screens.map((c) => c.toDataURL('image/png')), [screens]);

  // Scroll -> target rotation
  useLayoutEffect(() => {
    if (reduced) return undefined;
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: root.current,
        start: 'top top',
        end: '+=300%',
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

  // Three scene lifecycle (only while near the viewport)
  useEffect(() => {
    if (reduced || !near || !host.current) return undefined;
    let scene;
    let alive = true;
    let tick;
    import('../../lib/phoneScene.js').then(({ PhoneScene }) => {
      if (!alive) return;
      try {
        scene = new PhoneScene({ container: host.current, screens, onState: setState });
      } catch (e) {
        console.warn('[NailVitals] phone scene unavailable', e);
        return;
      }
      sceneRef.current = scene;
      const t = stepCurve(progress.current * 2) * Math.PI * 2;
      scene.rot = t;
      scene.setTarget(t);
      tick = (_t, d) => scene.tick(d / 1000);
      gsap.ticker.add(tick);
      const ro = new ResizeObserver(() => scene.resize());
      ro.observe(host.current);
      scene._ro = ro;
    });
    return () => {
      alive = false;
      if (tick) gsap.ticker.remove(tick);
      scene?._ro?.disconnect();
      scene?.dispose();
      sceneRef.current = null;
    };
  }, [near, reduced, screens]);

  if (reduced) {
    return (
      <section id="app" aria-label="The app" className="bg-paper px-5 py-24 md:px-10">
        <div className="mx-auto grid max-w-[1200px] gap-14 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <div key={s.key}>
              <PhoneFallback src={stills[i]} label={`${s.title} screen`} />
              <p className="mt-8 font-mono text-[11px] uppercase tracking-[0.16em] text-ink/55">{s.eyebrow}</p>
              <h3 className="mt-2 text-2xl font-medium tracking-[-0.02em]">{s.title}</h3>
              <p className="mt-2 text-ink/65">{s.body}</p>
            </div>
          ))}
        </div>
      </section>
    );
  }

  const theme = STEPS[state].theme;
  return (
    <section id="app" ref={root} aria-label="The app" className="relative">
      <div
        ref={pin}
        className="relative h-[100svh] w-full overflow-hidden transition-colors duration-700"
        style={{ backgroundColor: theme.bg, color: theme.fg }}
      >
        <div ref={host} className="absolute inset-0" />
        {!sceneRef.current && !near && (
          <div className="absolute inset-0 flex items-center justify-center">
            <PhoneFallback src={stills[state]} label="" />
          </div>
        )}

        {/* Copy */}
        <div className="pointer-events-none absolute inset-x-0 top-0 mx-auto max-w-[1440px] px-5 pt-24 md:px-10 md:pt-[22vh]">
          <div className="max-w-[340px]" aria-live="polite">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em]" style={{ color: theme.sub }}>
              {STEPS[state].eyebrow}
            </p>
            <h2 key={state} className="mt-3 animate-[nvIn_.6s_ease-out] text-[clamp(1.8rem,3.6vw,3rem)] font-medium leading-[0.98] tracking-tightest">
              {STEPS[state].title}
            </h2>
            <p className="mt-4 hidden text-[15px] leading-relaxed md:block" style={{ color: theme.sub }}>
              {STEPS[state].body}
            </p>
          </div>
        </div>

        {/* Step ticks */}
        <ol className="absolute bottom-8 left-1/2 flex -translate-x-1/2 gap-3" aria-hidden="true">
          {STEPS.map((s, i) => (
            <li
              key={s.key}
              className="h-1 rounded-full transition-all duration-500"
              style={{ width: i === state ? 36 : 12, background: theme.fg, opacity: i === state ? 0.9 : 0.25 }}
            />
          ))}
        </ol>

        {/* Floating callouts */}
        {STEPS.map((s, i) =>
          s.badges.map((b, j) => (
            <span
              key={`${s.key}-${j}`}
              aria-hidden={i !== state}
              className={`absolute ${b.pos} hidden rounded-full px-4 py-2 font-mono text-[11px] tracking-[0.08em] shadow-[0_10px_30px_-12px_rgba(0,0,0,0.35)] transition-all duration-500 sm:block`}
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
    </section>
  );
}
