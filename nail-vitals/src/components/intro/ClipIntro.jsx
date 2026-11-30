import { useEffect, useLayoutEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/** Animated ridge/whorl field: a fingerprint-like contour scan, cheap 2D canvas. */
function useRidgeCanvas(canvasRef, active, reduced) {
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return undefined;
    const ctx = c.getContext('2d');
    let w = 0, h = 0, raf = 0, t = 0, visible = true;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const size = () => {
      const r = c.getBoundingClientRect();
      w = r.width; h = r.height;
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    const draw = () => {
      ctx.fillStyle = '#061015';
      ctx.fillRect(0, 0, w, h);
      const g = ctx.createRadialGradient(w / 2, h * 0.55, 0, w / 2, h * 0.55, Math.max(w, h) * 0.6);
      g.addColorStop(0, 'rgba(18,181,166,0.28)');
      g.addColorStop(1, 'rgba(6,16,21,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // grid
      ctx.strokeStyle = 'rgba(94,242,222,0.06)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0.5; x < w; x += 40) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
      for (let y = 0.5; y < h; y += 40) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
      ctx.stroke();
      // whorl ridges
      const cx = w / 2, cy = h * 0.56, base = Math.min(w, h) * 0.035, step = Math.min(w, h) * 0.022;
      const rings = Math.ceil(Math.max(w, h) / step);
      for (let k = 0; k < rings; k++) {
        const r0 = base + k * step;
        const a = 0.05 + 0.25 * Math.exp(-k / 18);
        ctx.strokeStyle = `rgba(94,242,222,${a})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let i = 0; i <= 96; i++) {
          const th = (i / 96) * Math.PI * 2;
          const wob = Math.sin(th * 3 + t * 0.6 + k * 0.35) * step * 0.35 + Math.sin(th * 7 - t * 0.4 + k * 0.2) * step * 0.12;
          const r = r0 + wob;
          const x = cx + Math.cos(th) * r * 0.78;
          const y = cy + Math.sin(th) * r;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      // scan line
      const sy = ((t * 0.12) % 1) * h;
      const sg = ctx.createLinearGradient(0, sy - 60, 0, sy);
      sg.addColorStop(0, 'rgba(94,242,222,0)');
      sg.addColorStop(1, 'rgba(94,242,222,0.22)');
      ctx.fillStyle = sg;
      ctx.fillRect(0, sy - 60, w, 60);
      ctx.fillStyle = 'rgba(234,247,245,0.7)';
      ctx.fillRect(0, sy, w, 1);
    };
    const loop = () => {
      t += 1 / 60;
      if (visible) draw();
      raf = requestAnimationFrame(loop);
    };
    if (reduced) draw();
    else raf = requestAnimationFrame(loop);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(c);
    const ro = new ResizeObserver(() => { size(); draw(); });
    ro.observe(c);
    return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); };
  }, [canvasRef, active, reduced]);
}

export default function ClipIntro({ reduced }) {
  const root = useRef(null);
  const pin = useRef(null);
  const canvasRef = useRef(null);
  useRidgeCanvas(canvasRef, true, reduced);

  useLayoutEffect(() => {
    if (reduced) return undefined;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: root.current, start: 'top top', end: '+=100%', scrub: 0.6, pin: pin.current },
      });
      tl.fromTo(
        '[data-slit]',
        { clipPath: 'inset(15% 46% 15% 46% round 12px)' },
        { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'power2.inOut', duration: 1 },
        0,
      )
        .to('[data-left]', { xPercent: -40, autoAlpha: 0, duration: 0.55 }, 0)
        .to('[data-right]', { xPercent: 40, autoAlpha: 0, duration: 0.55 }, 0)
        .fromTo('[data-center]', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.4 }, 0.6)
        .to(document.getElementById('site-nav'), { opacity: 1, duration: 0.3 }, 0.7)
        .to('[data-cue]', { autoAlpha: 0, duration: 0.15 }, 0);
      // intro text entrance
      gsap.from('[data-intro-word]', { yPercent: 105, duration: 1.3, ease: 'expo.out', stagger: 0.1, delay: 0.1 });
      gsap.from('[data-slit]', { clipPath: 'inset(50% 46% 50% 46% round 12px)', duration: 1.4, ease: 'expo.out', delay: 0.2, immediateRender: false });
    }, root);
    return () => ctx.revert();
  }, [reduced]);

  return (
    <section id="top" ref={root} aria-label="Introduction" className="relative bg-paper">
      <div ref={pin} className="relative h-[100svh] w-full overflow-hidden">
        <div
          data-slit
          className="absolute inset-0"
          style={{ clipPath: reduced ? 'inset(0% 0% 0% 0% round 0px)' : 'inset(15% 46% 15% 46% round 12px)' }}
        >
          <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />
          <div
            data-center
            className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center text-[#EAF7F5]"
            style={{ opacity: reduced ? 1 : 0 }}
          >
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#5EF2DE]/80">Clubbing screening · on-device</p>
            <h1 className="mt-5 text-[clamp(3.25rem,11vw,10rem)] font-medium leading-[0.9] tracking-tightest">Nail Vitals</h1>
            <p className="mt-6 max-w-[40ch] text-[15px] leading-relaxed text-[#EAF7F5]/70 md:text-[17px]">
              Lovibond angle and DP/IP ratio from one side-view photo, measured on your iPhone.
            </p>
          </div>
        </div>

        {!reduced && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-start justify-between px-5 pb-20 pt-24 md:flex-row md:items-center md:px-10 md:py-0">
            <h2 data-left className="overflow-hidden text-[clamp(2.4rem,7vw,7rem)] font-medium leading-[0.9] tracking-tightest text-ink">
              <span data-intro-word className="block">Precision</span>
            </h2>
            <h2
              data-right
              className="max-w-[7ch] self-end overflow-hidden text-right md:self-auto text-[clamp(2.4rem,7vw,7rem)] font-medium leading-[0.9] tracking-tightest text-ink"
            >
              <span data-intro-word className="block">At Your Fingertips</span>
            </h2>
          </div>
        )}
        {!reduced && (
          <p data-cue className="absolute bottom-6 left-1/2 -translate-x-1/2 font-mono text-[10px] uppercase tracking-[0.2em] text-ink/50">
            Scroll
          </p>
        )}
      </div>
    </section>
  );
}
