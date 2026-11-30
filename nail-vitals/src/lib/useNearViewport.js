import { useEffect, useState } from 'react';

/**
 * True while the element is within `margin` of the viewport. WebGL sections use
 * this to create their renderer late and dispose it once scrolled away, so the
 * page never holds more than one or two GL contexts at a time.
 */
export function useNearViewport(ref, margin = '60% 0px') {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin]);
  return near;
}

/** Shared renderer defaults: DPR cap, transparent, sRGB out. */
export function glDpr() {
  return Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.5 : 1.75);
}

export function isMobile() {
  return window.matchMedia('(max-width: 767px), (hover: none)').matches;
}
