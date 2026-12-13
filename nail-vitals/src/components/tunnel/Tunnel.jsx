import { useEffect, useLayoutEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useNearViewport, isMobile } from '../../lib/useNearViewport.js';
import { drawDiagnostic } from '../../lib/drawDiagnostic.js';
import summaryDark from '../../assets/screens/18-summary-dark.webp';
import summaryLight from '../../assets/screens/01-summary.webp';
import trendShot from '../../assets/screens/03-clubbing-trend.webp';
import reportShot from '../../assets/screens/06-report-card.webp';
import checksShot from '../../assets/screens/09-check-numbers.webp';

gsap.registerPlugin(ScrollTrigger);

const SHOTS = [summaryDark, reportShot, trendShot, checksShot, summaryLight];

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

/**
 * Opening tunnel: the page starts inside it. Scrolling flies down the tunnel;
 * the last stretch jumps to warp, a burst of light, and the hero arrives.
 * Skipped entirely under reduced motion.
 */
export default function Tunnel({ reduced }) {
  const root = useRef(null);
  const pin = useRef(null);
  const host = useRef(null);
  const sceneRef = useRef(null);
  const live = useRef({ p: 0, v: 0 });
  const near = useNearViewport(root, '30% 0px');

  useLayoutEffect(() => {
    if (reduced) return undefined;
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: root.current,
        start: 'top top',
        end: '+=140%',
        pin: pin.current,
        scrub: true,
        onUpdate: (self) => {
          live.current.p = self.progress;
          live.current.v = self.getVelocity();
          sceneRef.current?.set(self.progress, live.current.v);
        },
      });
      const st = { trigger: root.current, scrub: true };
      // opening copy drifts off as the flight starts
      gsap.to('[data-tunnel-copy]', { autoAlpha: 0, y: -40, ease: 'none', scrollTrigger: { ...st, start: 'top top', end: '+=28%' } });
      gsap.to('[data-tunnel-cue]', { autoAlpha: 0, ease: 'none', scrollTrigger: { ...st, start: 'top top', end: '+=10%' } });
      // warp burst: light floods in at the jump, then clears to the black page
      gsap
        .timeline({ scrollTrigger: { ...st, start: 'top top-=100%', end: 'top top-=140%' } })
        .fromTo('[data-burst]', { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1.6, ease: 'power2.in', duration: 0.7 })
        .to('[data-burst]', { opacity: 0, ease: 'power1.out', duration: 0.3 })
        .fromTo('[data-blackout]', { opacity: 0 }, { opacity: 1, ease: 'none', duration: 0.3 }, 0.7);
    }, root);
    return () => ctx.revert();
  }, [reduced]);

  useEffect(() => {
    if (reduced || !near || !host.current) return undefined;
    let scene, tick, ro, alive = true;
    const diag = document.createElement('canvas');
    drawDiagnostic(diag, 1280, 720, 1);
    Promise.all([import('../../lib/tunnelScene.js'), loadImages(SHOTS)])
      .then(([{ TunnelScene }, imgs]) => {
        if (!alive) return;
        scene = new TunnelScene({ container: host.current, images: [...imgs, diag], rings: isMobile() ? 13 : 18 });
        sceneRef.current = scene;
        scene.set(live.current.p, 0);
        tick = (_t, d) => {
          live.current.v *= 0.9; // ScrollTrigger only reports velocity while scrolling
          scene.set(live.current.p, live.current.v);
          scene.tick(d / 1000);
        };
        gsap.ticker.add(tick);
        ro = new ResizeObserver(() => scene.resize());
        ro.observe(host.current);
      })
      .catch((e) => console.warn('[NailVitals] tunnel unavailable', e));
    return () => {
      alive = false;
      if (tick) gsap.ticker.remove(tick);
      ro?.disconnect();
      scene?.dispose();
      sceneRef.current = null;
    };
  }, [near, reduced]);

  if (reduced) return null;

  return (
    <section ref={root} aria-label="Intro" className="relative bg-black">
      <div ref={pin} className="relative h-[100svh] w-full overflow-hidden">
        <div ref={host} className="absolute inset-0" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: 'radial-gradient(ellipse 60% 60% at 50% 50%, transparent 40%, rgba(0,0,0,0.75) 100%)' }}
        />

        <div data-tunnel-copy className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center text-[#F2F7F6]">
          <p className="font-mono text-[12px] uppercase tracking-[0.2em] text-[#56B6C6]">Finger clubbing screening for iPhone</p>
          <p className="mt-5 text-[clamp(3.25rem,11vw,9.5rem)] font-medium leading-[0.9] tracking-tightest">Nail Vitals</p>
          <p className="mt-6 max-w-[38ch] text-[15px] leading-relaxed text-[#F2F7F6]/70 md:text-[17px]">
            Measure what’s usually judged by eye.
          </p>
        </div>

        <div data-tunnel-cue className="pointer-events-none absolute bottom-8 left-1/2 flex -translate-x-1/2 flex-col items-center gap-3 font-mono text-[12px] uppercase tracking-[0.2em] text-[#F2F7F6]/55">
          Scroll to enter
          <span className="block h-8 w-px animate-pulse bg-[#F2F7F6]/50" />
        </div>

        {/* warp burst + clear to black */}
        <div
          data-burst
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            opacity: 0,
            background: 'radial-gradient(circle at 50% 50%, #ffffff 0%, #CDEFF4 18%, #56B6C6 38%, rgba(19,112,138,0.4) 60%, transparent 75%)',
          }}
        />
        <div data-blackout aria-hidden="true" className="pointer-events-none absolute inset-0 bg-black" style={{ opacity: 0 }} />
      </div>
    </section>
  );
}
