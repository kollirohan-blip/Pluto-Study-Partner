import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { useNearViewport, isMobile } from '../../lib/useNearViewport.js';

export default function ParticleFinger({ reduced, coarse }) {
  const root = useRef(null);
  const host = useRef(null);
  const near = useNearViewport(root, '30% 0px');

  useEffect(() => {
    if (!near || !host.current) return undefined;
    let scene, tick, ro, io, alive = true;
    const el = root.current;
    const onMove = (e) => {
      const r = host.current.getBoundingClientRect();
      scene?.pointer(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    };
    const onLeave = () => scene?.leave();
    import('../../lib/particleScene.js').then(({ ParticleScene }) => {
      if (!alive) return;
      const mobile = isMobile();
      try {
        scene = new ParticleScene({
          container: host.current,
          count: mobile ? 15000 : 64000,
          interactive: !reduced,
          animated: !reduced,
        });
      } catch (e) {
        console.warn('[NailVitals] particle scene unavailable', e);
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
        el.addEventListener('pointerup', (e) => e.pointerType === 'touch' && onLeave());
      }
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
      scene?.dispose();
    };
  }, [near, reduced]);

  return (
    <section
      ref={root}
      aria-labelledby="particles-title"
      className="relative isolate h-[100svh] min-h-[620px] w-full overflow-hidden text-[#EAF7F5]"
      style={{
        background:
          'radial-gradient(ellipse 70% 55% at 50% 62%, #0F2A2E 0%, #071216 55%, #030708 100%)',
      }}
    >
      {/* lab haze + floor */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/60 to-transparent" />
      <div ref={host} className="absolute inset-0" style={{ touchAction: 'pan-y' }} />

      <div className="pointer-events-none relative mx-auto flex h-full max-w-[1440px] flex-col justify-between px-5 pb-10 pt-24 md:px-10">
        <div className="max-w-[440px]">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#5EF2DE]/80">The distal phalanx</p>
          <h2 id="particles-title" className="mt-3 text-[clamp(2rem,4.4vw,3.6rem)] font-medium leading-[0.95] tracking-tightest">
            Everything it needs is in one fingertip.
          </h2>
          <p className="mt-4 max-w-[40ch] text-[15px] leading-relaxed text-[#EAF7F5]/65">
            Clubbing changes the soft tissue under the nail fold before anything else. Nail Vitals
            measures that region and leaves the rest of your hand out of it.
          </p>
        </div>
        <div className="flex items-end justify-between gap-6 font-mono text-[10px] uppercase tracking-[0.16em] text-[#EAF7F5]/50">
          <span>{coarse ? 'Drag across the finger' : reduced ? 'Static view' : 'Move across the finger to scatter it'}</span>
          <span className="hidden sm:inline">Point cloud · {coarse ? '15k' : '64k'} samples</span>
        </div>
      </div>
    </section>
  );
}
