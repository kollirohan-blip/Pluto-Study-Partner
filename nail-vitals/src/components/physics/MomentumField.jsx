import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useNearViewport, isMobile } from '../../lib/useNearViewport.js';

const TONE_NAMES = ['Obsidian', 'Alabaster', 'Surgical teal', 'Pulse coral'];

export default function MomentumField({ reduced }) {
  const root = useRef(null);
  const host = useRef(null);
  const near = useNearViewport(root, '30% 0px');
  const [tone, setTone] = useState(0);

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
      aria-labelledby="momentum-title"
      className="relative isolate h-[100svh] min-h-[640px] w-full cursor-crosshair overflow-hidden bg-[#E3E6E7]"
    >
      <div ref={host} className="absolute inset-0" style={{ touchAction: 'pan-y' }} />
      <div className="pointer-events-none relative mx-auto flex h-full max-w-[1440px] flex-col items-center justify-center px-5 text-center md:px-10">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink/60">Nail Vitals for iPhone</p>
        <h2 id="momentum-title" className="mt-4 max-w-[13ch] text-[clamp(2.6rem,7vw,6.5rem)] font-medium leading-[0.92] tracking-tightest text-ink">
          Screen early. Check often.
        </h2>
        <p className="mt-5 max-w-[42ch] text-[15px] leading-relaxed text-ink/70 md:text-[17px]">
          A two-minute side-view scan, on a schedule you set, with numbers you can bring to your clinician.
        </p>
        <a
          href="#get"
          className="pointer-events-auto mt-8 inline-flex items-center gap-3 rounded-full bg-ink px-7 py-4 text-[15px] font-medium text-paper transition-transform hover:scale-[1.02] active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
        >
          Download for iPhone
        </a>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-6 mx-auto flex max-w-[1440px] justify-between px-5 font-mono text-[10px] uppercase tracking-[0.16em] text-ink/55 md:px-10">
        <span>{reduced ? 'Click to change tone' : 'Push through them · click to scatter'}</span>
        <span aria-live="polite">Tone · {TONE_NAMES[tone]}</span>
      </div>
    </section>
  );
}
