import { useEffect, useState } from 'react';

const REDUCED = '(prefers-reduced-motion: reduce)';
// Touch-first devices: no hover, or a coarse primary pointer
const COARSE = '(hover: none), (pointer: coarse)';

function read() {
  if (typeof window === 'undefined' || !window.matchMedia) return { reduced: false, coarse: false };
  return {
    reduced: window.matchMedia(REDUCED).matches,
    coarse: window.matchMedia(COARSE).matches,
  };
}

export function useMotionPrefs() {
  const [prefs, setPrefs] = useState(read);
  useEffect(() => {
    const mqs = [window.matchMedia(REDUCED), window.matchMedia(COARSE)];
    const on = () => setPrefs(read());
    mqs.forEach((m) => m.addEventListener('change', on));
    return () => mqs.forEach((m) => m.removeEventListener('change', on));
  }, []);
  return prefs;
}
