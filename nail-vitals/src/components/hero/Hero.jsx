import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import DiagnosticReveal from './DiagnosticReveal.jsx';
import summaryShot from '../../assets/screens/18-summary-dark.webp';
import { openScan } from '../ScanVideo.jsx';
import { FINGER_OUTLINE_D, DETAILS, figureBox, phoneBox, pathToSvg, NAIL_BED, MOBILE_FIG_GAP, MOBILE_FIG_VISIBLE } from '../../lib/fingerGeometry.js';

gsap.registerPlugin(ScrollTrigger);

const HEADLINE = ['The fingertip,', 'measured.'];

const METRICS = [
  { value: '176°', label: 'Nail-angle limit · JAMA 2001' },
  { value: '192°', label: 'Fingertip-angle limit' },
  { value: '1.0', label: 'Thickness-ratio limit' },
  { value: '≈168°', label: 'Typical nail angle · Bentley 1976' },
];

export default function Hero({ reduced, coarse }) {
  const heroRef = useRef(null);
  const contentRef = useRef(null);
  const revealRef = useRef(null);
  const coordRef = useRef(null);
  // Seed from the viewport so the outline exists before the intro timeline runs
  const [box, setBox] = useState(() =>
    figureBox(window.innerWidth, Math.max(window.innerHeight, 680)),
  );
  const [stacked, setStacked] = useState(() => window.innerWidth < 1024);
  const [phone, setPhone] = useState(null);

  // Keep the light-layer outline registered to the diagnostic layer
  useLayoutEffect(() => {
    const hero = heroRef.current;
    const update = () => {
      const r = hero.getBoundingClientRect();
      setBox(figureBox(r.width, r.height));
      setStacked(r.width < 1024);
      setPhone(r.width >= 1024 ? phoneBox(r.width, r.height) : null);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(hero);
    return () => ro.disconnect();
  }, []);

  const onCursor = useCallback((x, y) => {
    const el = coordRef.current;
    if (el) el.textContent = `X ${String(Math.round(x)).padStart(4, '0')}  Y ${String(Math.round(y)).padStart(4, '0')}`;
  }, []);

  // Intro + scroll-out
  useLayoutEffect(() => {
    if (reduced) return undefined;
    const ctx = gsap.context(() => {
      // plays as the hero arrives out of the tunnel warp
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' }, scrollTrigger: { trigger: heroRef.current, start: 'top 75%', once: true } });
      tl.from('[data-line]', { yPercent: 110, duration: 1.3, stagger: 0.09 }, 0.1)
        .from('[data-fade]', { y: 14, autoAlpha: 0, duration: 1, stagger: 0.06 }, 0.45)
        .from('[data-rule]', { scaleX: 0, transformOrigin: '0 50%', duration: 1.2 }, 0.3)
        .fromTo(
          '[data-draw]',
          { strokeDashoffset: 1 },
          { strokeDashoffset: 0, duration: 2.2, ease: 'power2.inOut', stagger: 0.25 },
          0.4,
        );

      // Scroll-out only where the hero fits the viewport (side-by-side layout)
      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        gsap.to(contentRef.current, {
          yPercent: -8,
          autoAlpha: 0.15,
          ease: 'none',
          scrollTrigger: { trigger: heroRef.current, start: 'top top', end: 'bottom top', scrub: true },
        });
        gsap.to(revealRef.current, {
          autoAlpha: 0,
          ease: 'none',
          scrollTrigger: { trigger: heroRef.current, start: 'center top', end: 'bottom top', scrub: true },
        });
      });
    }, heroRef);
    return () => ctx.revert();
  }, [reduced]);

  return (
    <section
      ref={heroRef}
      aria-labelledby="hero-title"
      className="relative isolate flex min-h-[100svh] w-full flex-col overflow-hidden bg-black"
      style={{ minHeight: 'max(100svh, 680px)' }}
    >
      {/* L0: paper + hairline grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px)',
          backgroundSize: '80px 80px',
          maskImage: 'radial-gradient(ellipse 80% 70% at 65% 55%, #000 30%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 80% 70% at 65% 55%, #000 30%, transparent 100%)',
        }}
      />

      {/* L1: diagnostic layer + reveal */}
      <DiagnosticReveal
        heroRef={heroRef}
        revealRef={revealRef}
        reduced={reduced}
        coarse={coarse}
        onCursor={onCursor}
      />

      {/*
        L2: content. White + mix-blend-difference renders as ink on paper and
        inverts to light wherever the dark diagnostic layer is revealed beneath.
      */}
      <div
        ref={contentRef}
        className="relative z-10 flex flex-1 flex-col text-white mix-blend-difference"
      >
        {/* Light-mode figure outline, registered to the diagnostic wireframe */}
        {box && (
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute"
            style={{ left: box.x, top: box.y, width: box.w, height: box.h }}
            viewBox="0 0 1000 600"
            preserveAspectRatio="none"
            fill="none"
          >
            <defs>
              <linearGradient id="nv-fade" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0" stopColor="#fff" stopOpacity="0" />
                <stop offset="0.42" stopColor="#fff" stopOpacity="1" />
              </linearGradient>
              <mask id="nv-fade-mask">
                <rect width="1000" height="600" fill="url(#nv-fade)" />
              </mask>
            </defs>
            <g mask="url(#nv-fade-mask)" stroke="currentColor" vectorEffect="non-scaling-stroke">
              <path
                data-draw
                d={FINGER_OUTLINE_D}
                pathLength="1"
                strokeDasharray="1"
                strokeWidth="1.25"
                vectorEffect="non-scaling-stroke"
                opacity="0.9"
              />
              <path
                data-draw
                d={pathToSvg(NAIL_BED)}
                pathLength="1"
                strokeDasharray="1"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
                opacity="0.5"
              />
              {DETAILS.map((d) => (
                <path key={d} data-draw d={d} pathLength="1" strokeDasharray="1" strokeWidth="0.9" vectorEffect="non-scaling-stroke" opacity="0.55" />
              ))}
            </g>
          </svg>
        )}


        {/* Body */}
        <div className="relative mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-5 pb-6 pt-24 md:px-10 md:pt-[14vh]">
          <div data-fade className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-3 font-mono text-[11px] uppercase tracking-[0.16em] text-white/65">
            <span className="flex items-center gap-3">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-white" aria-hidden="true" />
              Finger clubbing screening · iPhone
            </span>
            <span className="rounded-full border border-white/40 px-3 py-1 tracking-[0.12em]">In private testing on iPhone</span>
          </div>

          <h1
            id="hero-title"
            className="max-w-[11ch] text-[clamp(2.75rem,6.6vw,6.25rem)] font-medium leading-[0.92] tracking-tightest"
          >
            {HEADLINE.map((l) => (
              <span key={l} className="line-mask">
                <span data-line className="block">{l}</span>
              </span>
            ))}
          </h1>

          <div data-rule className="mt-8 h-px w-full max-w-[520px] bg-white/40" aria-hidden="true" />

          <p data-fade className="mt-6 max-w-[48ch] text-[15px] leading-relaxed text-white/70 md:text-[17px]">
            Three side photos of your index finger. Nail Vitals measures the three signs doctors use
            to check for clubbing, the <span className="text-white">nail angle</span>, the{' '}
            <span className="text-white">fingertip angle</span> and the{' '}
            <span className="text-white">thickness ratio</span>, and compares each with its published
            limit. Do it every few weeks and watch your own trend.
          </p>

          <div data-fade className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={openScan}
              className="group inline-flex items-center gap-3 rounded-full bg-white px-6 py-3.5 text-[15px] font-medium text-black transition-transform active:scale-[0.98]"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" fill="currentColor">
                <path d="M3 1.5v11l9-5.5z" />
              </svg>
              Watch a real scan
            </button>
            <a
              href="#method"
              className="inline-flex items-center gap-2 rounded-full px-5 py-3.5 text-[15px] text-white/80 underline-offset-4 transition-colors hover:text-white hover:underline"
            >
              How it measures
              <span aria-hidden="true">→</span>
            </a>
          </div>

          <p data-fade className="mt-5 max-w-[52ch] font-mono text-[10.5px] uppercase leading-relaxed tracking-[0.1em] text-white/50">
            A screening aid, not a diagnosis. Share any result with your doctor.
          </p>

          {/* Bottom rail */}
          <div className="mt-auto flex flex-col gap-6 pt-10 md:flex-row md:items-end md:justify-between">
            <dl className="grid max-w-[640px] grid-cols-2 gap-x-8 gap-y-5 sm:grid-cols-4">
              {METRICS.map((m) => (
                <div key={m.label} data-fade className="border-t border-white/30 pt-3">
                  <dt className="sr-only">{m.label}</dt>
                  <dd className="tabular text-[20px] font-medium tracking-[-0.02em] md:text-[22px]">{m.value}</dd>
                  <dd className="mt-1 font-mono text-[10px] uppercase leading-snug tracking-[0.12em] text-white/55">
                    {m.label}
                  </dd>
                </div>
              ))}
            </dl>
            <div
              data-fade
              aria-hidden="true"
              className="hidden items-center gap-4 font-mono text-[10px] uppercase tracking-[0.16em] text-white/55 md:flex"
            >
              <span className="flex items-center gap-2">
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <path d="M6 0v12M0 6h12" stroke="currentColor" strokeWidth="1" />
                </svg>
                {coarse ? 'Touch to inspect' : reduced ? 'Hover to inspect' : 'Move cursor to inspect'}
              </span>
              <span ref={coordRef} className="tabular min-w-[15ch] text-white/80">
                X 0000  Y 0000
              </span>
            </div>
          </div>

          {/* Stacked layouts: reserve room so the figure sits below the copy */}
          {stacked && box && <div aria-hidden="true" style={{ height: box.h * MOBILE_FIG_VISIBLE + MOBILE_FIG_GAP }} />}
        </div>
      </div>

      {/* Real app screenshot (outside the blend layer so it keeps its true colours) */}
      {phone && (
        <figure
          data-fade
          className="absolute z-20 m-0"
          style={{ left: phone.x, top: phone.y, width: phone.w }}
        >
          <div className="rounded-[44px] bg-[#2a2f33] p-[7px] shadow-[0_40px_120px_-30px_rgba(86,182,198,0.35)] ring-1 ring-white/10">
            <img src={summaryShot} alt="Nail Vitals Summary screen: nail angle 166.8°, Typical, below the 176° limit" className="block w-full rounded-[38px]" />
          </div>
          <figcaption className="mt-3 text-center font-mono text-[10px] uppercase tracking-[0.14em] text-white/45">
            Real app · sample history
          </figcaption>
        </figure>
      )}

      <p className="sr-only">
        Illustration: a side-view fingertip with an example nail angle of 166.8 degrees against the
        176 degree limit, and a thickness ratio of 0.82 against the limit of 1.0.
      </p>
    </section>
  );
}
