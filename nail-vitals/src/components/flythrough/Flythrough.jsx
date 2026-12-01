import { useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import reportShot from '../../assets/screens/06-report-card.webp';
import trendShot from '../../assets/screens/03-clubbing-trend.webp';

gsap.registerPlugin(ScrollTrigger);

const STATIONS = [
  {
    n: '01',
    title: 'Point and hold',
    body: 'Hold your index finger up, side-on to the camera. A live outline turns green when you’re lined up, a voice coaches you, and the photo takes itself. Three photos take about a minute.',
    meta: '3 SIDE PHOTOS · ABOUT A MINUTE',
    icon: 'capture',
    shot: null, // camera screens still to be recorded on a phone
  },
  {
    n: '02',
    title: 'Three signs, one clear result',
    body: 'Nail angle, fingertip angle and thickness ratio, each against its published limit. The result is the middle of 3 readings, and it takes 2 of the 3 signs to suggest a doctor.',
    meta: 'TYPICAL · MEASURE AGAIN · WORTH DISCUSSING',
    icon: 'angle',
    shot: reportShot,
    alt: 'Result screen: Nothing stood out today, 166.8° ± 3°, Typical',
  },
  {
    n: '03',
    title: 'Your trend over time',
    body: 'Every assessment lands on your own chart, with the typical band and the limit marked. A reminder brings you back: in 2 weeks after a typical result, tomorrow after “measure again”.',
    meta: '1M · 6M · 1Y',
    icon: 'bell',
    shot: trendShot,
    alt: 'Clubbing page: nail-angle trend over 6 months under the 176° cut-off',
  },
];

// Distance of each station from the plane's bottom edge (px, plane space)
const GAP = 1150;
const FIRST = 300;
const dist = (i) => FIRST + i * GAP;
const LAST = STATIONS.length - 1;
const PLANE_H = FIRST + GAP * STATIONS.length + 900;

function Icon({ kind }) {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.5 };
  return (
    <svg width="56" height="40" viewBox="0 0 56 40" aria-hidden="true">
      {kind === 'capture' && (
        <>
          <rect x="1" y="1" width="54" height="38" rx="6" {...p} />
          <path d="M8 25 C18 23 30 21 38 22 C44 22 48 25 48 28 C48 31 44 32 38 31 C28 30 18 31 8 31" {...p} />
          <path d="M8 25 C18 23 30 21 38 22 C44 22 48 25 48 28 C48 31 44 32 38 31 C28 30 18 31 8 31" fill="none" stroke="#12B5A6" strokeWidth="2.5" opacity="0.55" />
        </>
      )}
      {kind === 'landmarks' && (
        <>
          {[[8, 28], [20, 20], [32, 16], [44, 22], [48, 30], [30, 32]].map(([x, y], i) => (
            <rect key={i} x={x - 3} y={y - 3} width="6" height="6" {...p} />
          ))}
          <path d="M8 28 L20 20 L32 16 L44 22 L48 30 L30 32 Z" {...p} opacity="0.5" />
        </>
      )}
      {kind === 'angle' && (
        <>
          <path d="M4 26 H30 L52 18" {...p} />
          <path d="M18 26 A12 12 0 0 1 41.5 22" {...p} />
          <path d="M30 26 H54" {...p} strokeDasharray="3 3" opacity="0.6" />
        </>
      )}
      {kind === 'bell' && (
        <>
          <path d="M18 30 V20 A10 10 0 0 1 38 20 V30 L41 33 H15 Z" {...p} />
          <path d="M25 36 H31" {...p} />
          <circle cx="42" cy="10" r="4" fill="currentColor" />
        </>
      )}
    </svg>
  );
}

function StationCard({ s, flat }) {
  return (
    <article
      className={`w-[min(88vw,520px)] rounded-[20px] border border-white/12 bg-[#111517]/95 p-6 shadow-[0_40px_90px_-30px_rgba(0,0,0,0.9)] md:p-8 ${
        flat ? '' : 'backdrop-blur'
      }`}
    >
      <div className="flex items-start justify-between text-[#56B6C6]">
        <span className="font-mono text-[12px] tracking-[0.14em] text-white/55">STEP {s.n}</span>
        <Icon kind={s.icon} />
      </div>
      {s.shot && (
        <div className="mt-5 h-[220px] overflow-hidden rounded-[14px] border border-white/10 md:h-[250px]">
          <img src={s.shot} alt={s.alt} className="w-full" />
        </div>
      )}
      <h3 className="mt-5 text-[clamp(1.6rem,2.6vw,2.1rem)] font-medium leading-tight tracking-[-0.02em] text-[#F2F7F6]">{s.title}</h3>
      <p className="mt-3 text-[16px] leading-relaxed text-white/70 md:text-[17px]">{s.body}</p>
      <p className="mt-5 border-t border-white/10 pt-4 font-mono text-[12px] tracking-[0.12em] text-[#56B6C6]">{s.meta}</p>
    </article>
  );
}

export default function Flythrough({ reduced }) {
  const root = useRef(null);
  const pin = useRef(null);
  const plane = useRef(null);
  const stationRefs = useRef([]);
  const [active, setActive] = useState(-1);

  useLayoutEffect(() => {
    if (reduced) return undefined;
    const ctx = gsap.context(() => {
      const st = { rx: 0, ty: 0 };
      let lastActive = -2;
      const apply = () => {
        const el = plane.current;
        if (!el) return;
        el.style.setProperty('--rx', `${st.rx}deg`);
        el.style.transform = `translateX(-50%) rotateX(${st.rx}deg) translateY(${st.ty}px)`;
        const vh = pin.current.clientHeight;
        let act = -1;
        stationRefs.current.forEach((node, i) => {
          if (!node) return;
          // distance of the station ahead of the plane's (moving) bottom edge
          const ahead = dist(i) - st.ty;
          const tilt = st.rx / 55;
          // fade out as it passes under the camera, fade in from the far haze
          const near = gsap.utils.clamp(0, 1, (ahead + 260) / 260);
          const far = gsap.utils.clamp(0, 1, 1 - (ahead - vh * 2.4) / 900);
          node.style.opacity = String(tilt > 0.01 ? Math.min(near, far) : near);
          if (ahead > -120 && ahead < GAP * 0.75 && act === -1) act = i;
        });
        if (act !== lastActive) {
          lastActive = act;
          setActive(act);
        }
      };
      apply();
      const endTy = dist(LAST) - 0.16 * window.innerHeight;
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        onUpdate: apply,
        scrollTrigger: {
          trigger: root.current,
          start: 'top top',
          end: '+=330%',
          scrub: 0.8,
          pin: pin.current,
          invalidateOnRefresh: true,
        },
      });
      tl.to(st, { rx: 55, duration: 0.14, ease: 'power2.inOut' })
        .to(st, { ty: dist(LAST) - 120, duration: 0.72 })
        .to(st, { rx: 0, ty: () => endTy, duration: 0.14, ease: 'power2.inOut' });
    }, root);
    return () => ctx.revert();
  }, [reduced]);

  if (reduced) {
    return (
      <section id="method" aria-labelledby="method-title" className="bg-black px-5 py-24 text-[#F2F7F6] md:px-10">
        <div className="mx-auto max-w-[1440px]">
          <h2 id="method-title" className="text-[clamp(2rem,4.5vw,3.5rem)] font-medium tracking-tightest">How it works</h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {STATIONS.map((s) => <StationCard key={s.n} s={s} flat />)}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="method" ref={root} aria-labelledby="method-title" className="relative bg-black text-[#F2F7F6]">
      <div
        ref={pin}
        className="relative h-[100svh] w-full overflow-hidden"
        style={{ perspective: '1200px', perspectiveOrigin: '50% 20%' }}
      >
        {/* Overlay: title + station index */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 mx-auto flex max-w-[1440px] items-start justify-between px-5 pt-24 md:px-10">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#56B6C6]">How it works</p>
            <h2 id="method-title" className="mt-3 max-w-[14ch] text-[clamp(1.9rem,4vw,3.25rem)] font-medium leading-[0.95] tracking-tightest">
              Three photos, about a minute.
            </h2>
          </div>
          <ol className="hidden gap-2 font-mono text-[11px] tracking-[0.12em] md:flex md:flex-col" aria-label="Stations">
            {STATIONS.map((s, i) => (
              <li
                key={s.n}
                className={`flex items-center gap-3 transition-colors duration-300 ${i === active ? 'text-white' : 'text-white/35'}`}
                aria-current={i === active ? 'step' : undefined}
              >
                <span className={`h-px transition-all duration-300 ${i === active ? 'w-8 bg-white' : 'w-4 bg-white/35'}`} />
                {s.n} {s.title}
              </li>
            ))}
          </ol>
        </div>

        {/* Horizon haze (kept off the plane: masks would flatten its 3D children) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[30%] bg-gradient-to-b from-black via-black/90 to-transparent"
        />

        {/* The plane */}
        <div
          ref={plane}
          className="absolute bottom-[6vh] left-1/2"
          style={{
            width: 'min(1100px, 94vw)',
            height: PLANE_H,
            transformOrigin: '50% 100%',
            transformStyle: 'preserve-3d',
            transform: 'translateX(-50%)',
            willChange: 'transform',
            backgroundColor: 'rgba(8,14,16,0.9)',
            backgroundImage:
              'linear-gradient(to right, rgba(86,182,198,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(86,182,198,0.14) 1px, transparent 1px), linear-gradient(to right, rgba(86,182,198,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(86,182,198,0.06) 1px, transparent 1px)',
            backgroundSize: '120px 120px, 120px 120px, 24px 24px, 24px 24px',
            borderLeft: '1px solid rgba(86,182,198,0.35)',
            borderRight: '1px solid rgba(86,182,198,0.35)',
          }}
        >
          {/* runway centre line + distance marks */}
          <div className="absolute inset-y-0 left-1/2 w-px bg-[rgba(86,182,198,0.35)]" aria-hidden="true" />
          {Array.from({ length: Math.floor(PLANE_H / 300) }).map((_, i) => (
            <span
              key={i}
              aria-hidden="true"
              className="absolute left-[calc(50%+10px)] font-mono text-[10px] tracking-[0.12em] text-[rgba(86,182,198,0.6)]"
              style={{ bottom: i * 300 }}
            >
              {String(i * 300).padStart(4, '0')} MM
            </span>
          ))}

          {STATIONS.map((s, i) => (
            <div
              key={s.n}
              className={`absolute ${i % 2 ? 'md:left-[50%]' : 'md:left-[3%]'} left-1/2 -translate-x-1/2 md:translate-x-0`}
              style={{ bottom: dist(i), transformStyle: 'preserve-3d' }}
            >
              {/* contact shadow on the plane */}
              <div
                aria-hidden="true"
                className="absolute -bottom-3 left-[8%] h-6 w-[84%] rounded-[50%] bg-[#56B6C6]/20 blur-lg"
              />
              <div
                style={{
                  transformOrigin: '50% 100%',
                  transform: 'rotateX(calc(var(--rx, 0deg) * -1)) translateZ(30px)',
                }}
              >
                <div ref={(n) => (stationRefs.current[i] = n)}>
                  <StationCard s={s} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
