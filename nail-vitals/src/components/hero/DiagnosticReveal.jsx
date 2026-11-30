import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { drawDiagnostic } from '../../lib/drawDiagnostic.js';
import { webglAvailable } from '../../lib/webgl.js';
import { figureBox, LM, FIG_W, FIG_H } from '../../lib/fingerGeometry.js';

/**
 * Renders the diagnostic layer and reveals it:
 *  - 'fluid'    WebGL viscous trail (fine pointer, motion allowed, WebGL ok)
 *  - 'gradient' soft radial lens via CSS mask (touch, reduced motion, no WebGL)
 *
 * `heroRef` is the element that receives pointer input.
 * `onCursor(x, y)` is called with hero-local px for the coordinate readout.
 */
export default function DiagnosticReveal({ heroRef, reduced, coarse, onCursor, revealRef }) {
  const wantFluid = !reduced && !coarse;
  const [mode, setMode] = useState(() => (wantFluid && webglAvailable() ? 'fluid' : 'gradient'));
  const hostRef = useRef(null);
  const lensRef = useRef(null);

  useEffect(() => {
    setMode(wantFluid && webglAvailable() ? 'fluid' : 'gradient');
  }, [wantFluid]);

  useEffect(() => {
    const hero = heroRef.current;
    const host = hostRef.current;
    if (!hero || !host) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const canvas = mode === 'gradient' ? lensRef.current : document.createElement('canvas');
    let size = { w: 0, h: 0 };

    const paint = () => {
      const r = hero.getBoundingClientRect();
      size = { w: r.width, h: r.height };
      drawDiagnostic(canvas, r.width, r.height, dpr);
    };
    paint();

    let cleanup = () => {};

    if (mode === 'fluid') {
      let disposed = false;
      let teardown = () => {};
      cleanup = () => {
        disposed = true;
        teardown();
      };
      // Three.js is only fetched when the fluid path is actually used
      import('../../lib/FluidReveal.js')
        .then(({ FluidReveal }) => {
          if (disposed) return;
          teardown = startFluid(FluidReveal);
        })
        .catch((err) => {
          console.warn('[NailVitals] WebGL reveal unavailable, using gradient fallback.', err);
          if (!disposed) setMode('gradient');
        });
    } else {
      cleanup = startGradient();
    }

    function startFluid(FluidReveal) {
      let fluid;
      try {
        fluid = new FluidReveal({ container: host, sceneCanvas: canvas });
      } catch (err) {
        console.warn('[NailVitals] WebGL reveal unavailable, using gradient fallback.', err);
        setMode('gradient');
        return () => {};
      }

      const toLocal = (e) => {
        const r = hero.getBoundingClientRect();
        return [e.clientX - r.left, e.clientY - r.top];
      };
      const onMove = (e) => {
        if (e.pointerType === 'touch') return;
        const [x, y] = toLocal(e);
        fluid.pointer(x, y);
        onCursor?.(x, y);
      };
      const onLeave = () => fluid.leave();
      hero.addEventListener('pointermove', onMove, { passive: true });
      hero.addEventListener('pointerleave', onLeave);

      const tick = (_t, deltaMS) => fluid.tick(deltaMS / 1000);
      gsap.ticker.add(tick);

      // Pause off-screen
      const io = new IntersectionObserver(([entry]) => fluid.setRunning(entry.isIntersecting), {
        threshold: 0,
      });
      io.observe(hero);

      const ro = new ResizeObserver(() => {
        const r = hero.getBoundingClientRect();
        if (Math.abs(r.width - size.w) < 1 && Math.abs(r.height - size.h) < 1) return;
        paint();
        fluid.resize();
        fluid.refreshScene();
      });
      ro.observe(hero);

      // Webfonts change the canvas labels: repaint once they're in
      document.fonts?.ready.then(() => {
        paint();
        fluid.refreshScene();
      });

      // Context loss -> fall back rather than leave a dead canvas
      const lost = (e) => {
        e.preventDefault();
        setMode('gradient');
      };
      fluid.renderer.domElement.addEventListener('webglcontextlost', lost);

      return () => {
        hero.removeEventListener('pointermove', onMove);
        hero.removeEventListener('pointerleave', onLeave);
        gsap.ticker.remove(tick);
        io.disconnect();
        ro.disconnect();
        fluid.renderer.domElement.removeEventListener('webglcontextlost', lost);
        fluid.dispose();
      };
    }

    function startGradient() {
      // Gradient lens fallback
      const lens = canvas;
      const setVar = (k, v) => lens.style.setProperty(k, v);
      const homeXY = () => {
        const b = figureBox(size.w, size.h);
        return [b.x + (LM.nailFold[0] / FIG_W) * b.w, b.y + (LM.nailFold[1] / FIG_H) * b.h];
      };
      const radius = () => Math.round(Math.max(110, Math.min(size.w, size.h) * (coarse ? 0.32 : 0.22)));

      // Seed at the nail fold before quickTo captures its starting values
      const [hx, hy] = homeXY();
      const pos = { x: hx, y: hy, o: 0 };
      const apply = () => {
        setVar('--x', `${pos.x}px`);
        setVar('--y', `${pos.y}px`);
        lens.style.opacity = String(pos.o);
      };
      const animated = !reduced;
      const qx = animated ? gsap.quickTo(pos, 'x', { duration: 0.6, ease: 'power3.out', onUpdate: apply }) : null;
      const qy = animated ? gsap.quickTo(pos, 'y', { duration: 0.6, ease: 'power3.out', onUpdate: apply }) : null;
      const moveTo = (x, y) => {
        if (animated) {
          qx(x);
          qy(y);
        } else {
          pos.x = x;
          pos.y = y;
          apply();
        }
      };
      const fade = (o, delay = 0) => {
        if (animated) gsap.to(pos, { o, duration: 0.5, delay, ease: 'power2.out', onUpdate: apply, overwrite: 'auto' });
        else {
          pos.o = o;
          apply();
        }
      };

      setVar('--r', `${radius()}px`);
      // Touch devices get a resting lens on the nail fold so the layer is discoverable
      apply();
      if (coarse) fade(1, reduced ? 0 : 1.1);

      const toLocal = (e) => {
        const r = hero.getBoundingClientRect();
        return [e.clientX - r.left, e.clientY - r.top];
      };
      let touching = false;
      const onMove = (e) => {
        if (e.pointerType === 'touch') touching = e.type === 'pointerdown' || touching;
        const [x, y] = toLocal(e);
        moveTo(x, y);
        onCursor?.(x, y);
        if (e.pointerType !== 'touch' || e.type === 'pointerdown') fade(1);
      };
      const onUp = (e) => {
        if (e.pointerType !== 'touch') return;
        touching = false;
        // Drift back to the resting lens on the nail fold
        const [x, y] = homeXY();
        setTimeout(() => moveTo(x, y), reduced ? 0 : 900);
      };
      const onLeave = (e) => {
        if (e.pointerType === 'touch') return;
        fade(0);
      };
      hero.addEventListener('pointermove', onMove, { passive: true });
      hero.addEventListener('pointerdown', onMove, { passive: true });
      hero.addEventListener('pointerup', onUp);
      hero.addEventListener('pointercancel', onUp);
      hero.addEventListener('pointerleave', onLeave);

      const ro = new ResizeObserver(() => {
        const r = hero.getBoundingClientRect();
        if (Math.abs(r.width - size.w) < 1 && Math.abs(r.height - size.h) < 1) return;
        paint();
        setVar('--r', `${radius()}px`);
        if (!touching) {
          const [x, y] = homeXY();
          pos.x = x;
          pos.y = y;
          apply();
        }
      });
      ro.observe(hero);
      document.fonts?.ready.then(paint);

      return () => {
        hero.removeEventListener('pointermove', onMove);
        hero.removeEventListener('pointerdown', onMove);
        hero.removeEventListener('pointerup', onUp);
        hero.removeEventListener('pointercancel', onUp);
        hero.removeEventListener('pointerleave', onLeave);
        ro.disconnect();
        gsap.killTweensOf(pos);
      };
    }

    return () => cleanup();
  }, [mode, heroRef, reduced, coarse, onCursor]);

  return (
    <div ref={revealRef} className="pointer-events-none absolute inset-0" aria-hidden="true">
      <div ref={hostRef} className="absolute inset-0" data-mode={mode} />
      {mode === 'gradient' && (
        <canvas
          ref={lensRef}
          className="absolute inset-0 h-full w-full"
          style={{
            opacity: 0,
            WebkitMaskImage:
              'radial-gradient(circle var(--r, 180px) at var(--x, 50%) var(--y, 50%), #000 0%, #000 42%, rgba(0,0,0,0.45) 72%, transparent 100%)',
            maskImage:
              'radial-gradient(circle var(--r, 180px) at var(--x, 50%) var(--y, 50%), #000 0%, #000 42%, rgba(0,0,0,0.45) 72%, transparent 100%)',
          }}
        />
      )}
    </div>
  );
}
