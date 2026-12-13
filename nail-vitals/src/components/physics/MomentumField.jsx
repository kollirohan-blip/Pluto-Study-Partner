import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useNearViewport, isMobile } from '../../lib/useNearViewport.js';
import { openScan } from '../ScanVideo.jsx';

const TONE_NAMES = ['Accent teal', 'Deep teal', 'Typical green', 'Amber', 'Burnt orange', 'Indigo', 'Pink', 'Graphite'];

export default function MomentumField({ reduced }) {
  const root = useRef(null);
  const host = useRef(null);
  const near = useNearViewport(root, '30% 0px');
  const [tone, setTone] = useState(0);
  // touch screens tap rather than click, and can't "push through" without a cursor
  const [touch] = useState(() => window.matchMedia('(hover: none), (pointer: coarse)').matches);

  useEffect(() => {
    if (!near || !host.current) return undefined;
    let scene, tick, ro, io, alive = true;
    const el = root.current;
    const norm = (e) => {
      const r = host.current.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1];
    };
    const onMove = (e) => scene?.pointer(...norm(e));
    const onLeave = () => scene?.leave();
    const onClick = (e) => {
      if (!scene || e.target.closest('a,button')) return;
      const swaps = scene.click(...norm(e), !reduced);
      const c = { t: 0 };
      const from = swaps.map((s) => s.mat.color.clone());
      const to = swaps.map((s) => s.mat.color.clone().set(s.hex));
      gsap.to(c, {
        t: 1,
        duration: reduced ? 0.01 : 0.9,
        ease: 'power2.inOut',
        onUpdate: () => {
          swaps.forEach((s, i) => s.mat.color.copy(from[i]).lerp(to[i], c.t));
          if (reduced) scene.render();
        },
      });
      setTone(scene.paletteShift);
    };

    import('../../lib/physicsScene.js').then(({ PhysicsScene }) => {
      if (!alive) return;
      try {
        scene = new PhysicsScene({ container: host.current, count: isMobile() ? 18 : 32, animated: !reduced });
      } catch (e) {
        console.warn('[NailVitals] physics scene unavailable', e);
        return;
      }
      if (reduced) {
        scene.render();
      } else {
        let running = true;
        tick = (_t, d) => running && scene.tick(d / 1000);
        gsap.ticker.add(tick);
        io = new IntersectionObserver(([en]) => (running = en.isIntersecting));
        io.observe(el);
        el.addEventListener('pointermove', onMove, { passive: true });
        el.addEventListener('pointerleave', onLeave);
      }
      el.addEventListener('click', onClick);
      ro = new ResizeObserver(() => scene.resize());
      ro.observe(host.current);
    });
    return () => {
      alive = false;
      if (tick) gsap.ticker.remove(tick);
      io?.disconnect();
      ro?.disconnect();
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      el.removeEventListener('click', onClick);
      scene?.dispose();
    };
  }, [near, reduced]);

  return (
    <section
      ref={root}
      aria-labelledby="close-title"
      className="relative isolate h-[100svh] min-h-[640px] w-full cursor-crosshair overflow-hidden bg-black"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: 'radial-gradient(ellipse 60% 50% at 50% 55%, rgba(19,112,138,0.28), transparent 70%)' }}
      />
      <div ref={host} className="absolute inset-0" style={{ touchAction: 'pan-y' }} />
      <div className="pointer-events-none relative mx-auto flex h-full max-w-[1440px] flex-col items-center justify-center px-5 text-center md:px-10">
        <h2 id="close-title" className="max-w-[16ch] text-[clamp(2.2rem,5.6vw,4.8rem)] font-medium leading-[0.95] tracking-tightest text-[#F2F7F6] [text-shadow:0_2px_24px_rgba(0,0,0,0.85)]">
          For 2,400 years, clubbing was judged by eye. Now it can be measured.
        </h2>
        <button
          type="button"
          onClick={openScan}
          className="pointer-events-auto mt-10 inline-flex items-center gap-3 rounded-full bg-[#F2F7F6] px-7 py-4 text-[15px] font-medium text-black transition-transform hover:scale-[1.02] active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#56B6C6]"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" fill="currentColor"><path d="M3 1.5v11l9-5.5z" /></svg>
          Watch the 45-second video
        </button>
        <p className="mt-6 font-mono text-[12px] uppercase tracking-[0.14em] text-white/60">Coming to iPhone</p>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-6 mx-auto flex max-w-[1440px] justify-between gap-6 px-5 font-mono text-[12px] uppercase tracking-[0.16em] text-white/55 md:px-10">
        <span>{reduced ? `${touch ? 'Tap' : 'Click'} to change colours` : touch ? 'Tap to scatter' : 'Push through them · click to scatter'}</span>
        <span aria-live="polite">App colour · {TONE_NAMES[tone]}</span>
      </div>
    </section>
  );
}
