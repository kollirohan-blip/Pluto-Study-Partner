import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useNearViewport, isMobile } from '../../lib/useNearViewport.js';
import { drawPanel } from '../../lib/screens.js';

gsap.registerPlugin(ScrollTrigger);

function CTA() {
  return (
    <div className="mx-auto flex max-w-[1100px] flex-col items-center px-5 text-center md:px-10">
      <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#5EF2DE]/80">Available for iPhone</p>
      <h2 id="get-title" className="mt-4 max-w-[14ch] text-[clamp(2.4rem,6.4vw,5.5rem)] font-medium leading-[0.92] tracking-tightest text-[#F2F7F6]">
        Know your numbers before your next appointment.
      </h2>
      <p className="mt-6 max-w-[46ch] text-[15px] leading-relaxed text-[#D9E6E4]/65 md:text-[17px]">
        Nail Vitals is a screening aid. It does not diagnose. Share any flagged result with a clinician.
      </p>
      <div className="mt-9 flex flex-wrap justify-center gap-3">
        <a
          href="#get"
          className="inline-flex items-center gap-3 rounded-full bg-[#F2F7F6] px-7 py-4 text-[15px] font-medium text-ink transition-transform hover:scale-[1.02] active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5EF2DE]"
        >
          Download for iPhone
        </a>
        <a href="#method" className="inline-flex items-center gap-2 rounded-full border border-[#F2F7F6]/30 px-6 py-4 text-[15px] text-[#F2F7F6]/85 transition-colors hover:border-[#F2F7F6]/70">
          How it measures
        </a>
      </div>
    </div>
  );
}

export default function Tunnel({ reduced }) {
  const root = useRef(null);
  const pin = useRef(null);
  const host = useRef(null);
  const sceneRef = useRef(null);
  const live = useRef({ p: 0, v: 0 });
  const near = useNearViewport(root, '40% 0px');
  const stills = useMemo(
    () => (reduced ? ['screen', 'angle', 'ratio', 'metric'].map((k) => drawPanel(k).toDataURL('image/jpeg', 0.85)) : []),
    [reduced],
  );

  useLayoutEffect(() => {
    if (reduced) return undefined;
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: root.current,
        start: 'top top',
        end: '+=380%',
        pin: pin.current,
        scrub: true,
        onUpdate: (self) => {
          live.current.p = self.progress;
          live.current.v = self.getVelocity();
          sceneRef.current?.set(self.progress, live.current.v);
        },
      });
      // settle: fade the tunnel out over the last stretch so it lands on the CTA
      gsap.fromTo(
        '[data-tunnel-veil]',
        { opacity: 0 },
        {
          opacity: 1,
          ease: 'none',
          scrollTrigger: { trigger: root.current, start: 'top top-=300%', end: 'top top-=380%', scrub: true },
        },
      );
      gsap.fromTo(
        '[data-tunnel-copy]',
        { autoAlpha: 1 },
        { autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top top-=20%', end: 'top top-=60%', scrub: true } },
      );
    }, root);
    return () => ctx.revert();
  }, [reduced]);

  useEffect(() => {
    if (reduced || !near || !host.current) return undefined;
    let scene, tick, ro, alive = true;
    import('../../lib/tunnelScene.js').then(({ TunnelScene }) => {
      if (!alive) return;
      try {
        scene = new TunnelScene({ container: host.current, rings: isMobile() ? 10 : 16 });
      } catch (e) {
        console.warn('[NailVitals] tunnel unavailable', e);
        return;
      }
      sceneRef.current = scene;
      scene.set(live.current.p, 0);
      scene.camZ = scene.startZ + (scene.endZ - scene.startZ) * live.current.p;
      tick = (_t, d) => {
        // velocity decays when scrolling stops (ScrollTrigger only reports on scroll)
        live.current.v *= 0.9;
        scene.set(live.current.p, live.current.v);
        scene.tick(d / 1000);
      };
      gsap.ticker.add(tick);
      ro = new ResizeObserver(() => scene.resize());
      ro.observe(host.current);
    });
    return () => {
      alive = false;
      if (tick) gsap.ticker.remove(tick);
      ro?.disconnect();
      scene?.dispose();
      sceneRef.current = null;
    };
  }, [near, reduced]);

  if (reduced) {
    return (
      <section id="get" aria-labelledby="get-title" className="bg-[#061015] py-24 md:py-32">
        <div className="mx-auto mb-16 grid max-w-[1200px] grid-cols-2 gap-3 px-5 md:grid-cols-4 md:px-10">
          {stills.map((s, i) => (
            <img key={i} src={s} alt="" className="aspect-video w-full rounded-[10px] object-cover opacity-80" />
          ))}
        </div>
        <CTA />
      </section>
    );
  }

  return (
    <>
      <section ref={root} aria-label="Inside the measurement" className="relative bg-[#061015]">
        <div ref={pin} className="relative h-[100svh] w-full overflow-hidden">
          <div ref={host} className="absolute inset-0" />
          <div data-tunnel-veil aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[#061015]" style={{ opacity: 0 }} />
          <div data-tunnel-copy className="pointer-events-none absolute inset-x-0 top-0 mx-auto max-w-[1440px] px-5 pt-24 text-[#EAF7F5] md:px-10">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#5EF2DE]/80">Inside the measurement</p>
            <h2 className="mt-3 max-w-[14ch] text-[clamp(2rem,4.4vw,3.6rem)] font-medium leading-[0.95] tracking-tightest">
              Screens, angles, ratios, references.
            </h2>
            <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.16em] text-[#EAF7F5]/50">Scroll faster to warp</p>
          </div>
        </div>
      </section>
      <section id="get" aria-labelledby="get-title" className="bg-[#061015] pb-28 pt-10 md:pb-40">
        <CTA />
      </section>
    </>
  );
}
