import { useEffect, useLayoutEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const ITEMS = [
  { k: 'LOVIBOND', v: '≈160°', d: 'Typical angle between nail fold and nail plate. 180° or more suggests clubbing.' },
  { k: 'DP/IP', v: '> 1.0', d: 'Distal over interphalangeal depth. Above 1.0 is the clubbing flag.' },
  { k: 'HAND POSE', v: '21 pts', d: 'Vision hand-pose landmarks locate the index finger and its joints.' },
  { k: 'CONTOURS', v: 'Sub-px', d: 'Contour detection traces the nail plate and fingertip outline.' },
  { k: 'LEVEL GUIDE', v: '< 1°', d: 'Capture waits until the finger is level with the camera.' },
  { k: 'REMINDERS', v: 'Local', d: 'Scheduled checkups use on-device notifications. No account.' },
  { k: 'STORAGE', v: 'On-device', d: 'Scans and results stay on your iPhone.' },
  { k: 'TREND', v: '1 timeline', d: 'Every scan on one chart, so change over weeks is visible.' },
];
const N = ITEMS.length;
const STEP = 360 / N;

export default function CylinderCarousel({ reduced }) {
  const root = useRef(null);
  const ring = useRef(null);
  const cardEls = useRef([]);
  const st = useRef({ angle: 0, vel: 0, scrub: 0, dragging: false, lastX: 0, lastT: 0, idle: 0, target: null });

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: root.current,
        start: 'top bottom',
        end: 'bottom top',
        onUpdate: (self) => {
          st.current.scrub = self.progress * 120; // scroll scrubs the ring
        },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const s = st.current;
    const el = root.current;
    const width = () => (window.innerWidth < 768 ? 220 : 290);
    let R = 0;
    const layout = () => {
      const w = width();
      R = Math.round((w / 2 / Math.tan(Math.PI / N)) * 1.18);
      const h = window.innerWidth < 768 ? 300 : 360;
      // centre each card on the ring axis so rotateY orbits the cylinder centre
      cardEls.current.forEach((c) => {
        if (!c) return;
        c.style.width = `${w}px`;
        c.style.height = `${h}px`;
        c.style.marginLeft = `${-w / 2}px`;
        c.style.marginTop = `${-h / 2}px`;
      });
    };
    layout();
    window.addEventListener('resize', layout);

    const render = () => {
      const a = s.angle + s.scrub;
      if (ring.current) ring.current.style.transform = `translateZ(${-R}px) rotateX(-8deg) rotateY(${-a}deg)`;
      cardEls.current.forEach((c, i) => {
        if (!c) return;
        const th = i * STEP;
        const rel = (((th - a) % 360) + 540) % 360 - 180; // -180..180, 0 = front
        const facing = Math.cos((rel * Math.PI) / 180); // 1 front, -1 back
        const f = (facing + 1) / 2;
        c.style.transform = `rotateY(${th}deg) translateZ(${R}px) scale(${0.82 + 0.18 * f ** 2})`;
        c.style.opacity = String(0.18 + 0.82 * f ** 1.6);
        c.style.filter = `brightness(${0.55 + 0.45 * f})`;
        c.style.zIndex = String(Math.round(f * 100));
        c.setAttribute('aria-hidden', f < 0.5 ? 'true' : 'false');
      });
    };

    let visible = false;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);
    const tick = (_t, dms) => {
      if (!visible) return;
      const dt = Math.min(dms / 1000, 1 / 30);
      if (s.target !== null) {
        // keyboard / button snap
        s.angle += (s.target - s.angle) * (1 - Math.exp(-dt * 8));
        if (Math.abs(s.target - s.angle) < 0.05) s.target = null;
      } else if (!s.dragging) {
        s.angle += s.vel * dt;
        s.vel *= Math.exp(-dt * 2.2); // inertia
        s.idle += dt;
        if (!reduced && s.idle > 1.2) s.angle += 5 * dt; // gentle auto-rotate
      }
      render();
    };
    gsap.ticker.add(tick);
    render();

    const down = (e) => {
      s.dragging = true;
      s.target = null;
      s.lastX = e.clientX;
      s.lastT = performance.now();
      s.vel = 0;
      el.setPointerCapture?.(e.pointerId);
    };
    const move = (e) => {
      if (!s.dragging) return;
      const now = performance.now();
      const dx = e.clientX - s.lastX;
      const d = -dx * 0.28;
      s.angle += d;
      s.vel = (d / Math.max(1, now - s.lastT)) * 1000;
      s.lastX = e.clientX;
      s.lastT = now;
      s.idle = 0;
    };
    const up = () => {
      s.dragging = false;
      s.idle = 0;
    };
    const wheel = (e) => {
      // horizontal wheel / trackpad swipe scrubs the ring; vertical keeps scrolling the page
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        e.preventDefault();
        s.angle += e.deltaX * 0.15;
        s.vel = 0;
        s.idle = 0;
        s.target = null;
      }
    };
    const stage = el.querySelector('[data-stage]');
    stage.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerup', up);
    stage.addEventListener('wheel', wheel, { passive: false });
    return () => {
      gsap.ticker.remove(tick);
      io.disconnect();
      window.removeEventListener('resize', layout);
      stage.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      stage.removeEventListener('wheel', wheel);
    };
  }, [reduced]);

  const nudge = (dir) => {
    const s = st.current;
    const a = s.angle + s.scrub;
    const snapped = Math.round(a / STEP) * STEP + dir * STEP;
    s.target = snapped - s.scrub;
    s.vel = 0;
    s.idle = 0;
  };

  return (
    <section ref={root} aria-labelledby="carousel-title" className="relative overflow-hidden bg-paper py-24 md:py-32">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-4 px-5 md:flex-row md:items-end md:justify-between md:px-10">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink/55">Technical highlights</p>
          <h2 id="carousel-title" className="mt-3 max-w-[18ch] text-[clamp(2rem,4.4vw,3.5rem)] font-medium leading-[0.95] tracking-tightest">
            The numbers behind a scan.
          </h2>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => nudge(-1)}
            className="grid h-11 w-11 place-items-center rounded-full border border-ink/25 transition-colors hover:bg-ink hover:text-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            aria-label="Previous highlight"
          >
            ←
          </button>
          <button
            type="button"
            onClick={() => nudge(1)}
            className="grid h-11 w-11 place-items-center rounded-full border border-ink/25 transition-colors hover:bg-ink hover:text-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            aria-label="Next highlight"
          >
            →
          </button>
        </div>
      </div>

      <div
        data-stage
        className="relative mt-10 h-[440px] cursor-grab select-none active:cursor-grabbing md:h-[520px]"
        style={{ perspective: '1500px', perspectiveOrigin: '50% 40%', touchAction: 'pan-y' }}
      >
        <div
          ref={ring}
          className="absolute left-1/2 top-1/2"
          style={{ transformStyle: 'preserve-3d', width: 0, height: 0 }}
        >
          {ITEMS.map((it, i) => (
            <article
              key={it.k}
              ref={(n) => (cardEls.current[i] = n)}
              className="absolute left-0 top-0"
              style={{ backfaceVisibility: 'hidden' }}
            >
              <div className="flex h-full flex-col justify-between rounded-[18px] border border-ink/12 bg-white p-6 shadow-[0_30px_60px_-36px_rgba(10,15,18,0.45)]">
                <div className="flex items-center justify-between font-mono text-[10.5px] tracking-[0.14em] text-ink/50">
                  <span>{it.k}</span>
                  <span className="h-1.5 w-1.5 rounded-full bg-[#12B5A6]" />
                </div>
                <div>
                  <p className="tabular text-[clamp(2.2rem,4vw,3.2rem)] font-medium leading-none tracking-[-0.03em] text-ink">{it.v}</p>
                  <p className="mt-4 text-[14px] leading-relaxed text-ink/65">{it.d}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
      <p className="mt-2 text-center font-mono text-[10px] uppercase tracking-[0.16em] text-ink/45">Drag or swipe to rotate</p>
    </section>
  );
}
