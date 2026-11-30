import { gsap } from 'gsap';

/** Shared Lenis handle + a scroll velocity signal that works with or without Lenis. */
let lenis = null;
export const setLenis = (l) => {
  lenis = l;
};
export const getLenis = () => lenis;

// px per second, smoothed. Works for native scroll too (mobile / reduced motion).
const state = { velocity: 0, lastY: 0, lastT: 0, started: false };
export function scrollVelocity() {
  if (!state.started) {
    state.started = true;
    state.lastY = window.scrollY;
    state.lastT = performance.now();
    gsap.ticker.add(() => {
      const now = performance.now();
      const dt = Math.max(1, now - state.lastT) / 1000;
      const y = window.scrollY;
      const raw = (y - state.lastY) / dt;
      state.velocity += (raw - state.velocity) * 0.25;
      state.lastY = y;
      state.lastT = now;
    });
  }
  return state.velocity;
}
