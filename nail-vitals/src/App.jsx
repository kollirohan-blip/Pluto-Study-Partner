import { useEffect } from 'react';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Hero from './components/hero/Hero.jsx';
import { useMotionPrefs } from './lib/useMotionPrefs.js';

gsap.registerPlugin(ScrollTrigger);

export default function App() {
  const { reduced, coarse } = useMotionPrefs();

  // Lenis drives scroll; GSAP's ticker drives Lenis so ScrollTrigger stays in sync.
  // Skipped under reduced motion; touch devices keep native scrolling.
  useEffect(() => {
    if (reduced) return undefined;
    const lenis = new Lenis({ duration: 1.1, smoothWheel: true, syncTouch: false });
    lenis.on('scroll', ScrollTrigger.update);
    const raf = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(raf);
      lenis.destroy();
    };
  }, [reduced]);

  return (
    <main>
      <Hero reduced={reduced} coarse={coarse} />

      {/* Placeholder for the next section so scroll behaviour can be exercised */}
      <section id="method" className="border-t border-ink/10 bg-paper px-5 py-28 md:px-10">
        <div className="mx-auto grid max-w-[1440px] gap-10 md:grid-cols-3">
          {[
            ['01', 'Capture', 'A guided side-view photo of the index finger, level with the camera.'],
            ['02', 'Measure', 'Vision locates the nail fold, plate and pad, then computes the Lovibond angle and DP/IP ratio.'],
            ['03', 'Recheck', 'Scheduled reminders repeat the measurement so change over time is visible.'],
          ].map(([n, t, d]) => (
            <div key={n} className="border-t border-ink/20 pt-5">
              <p className="font-mono text-[11px] tracking-[0.14em] text-ink/50">{n}</p>
              <h2 className="mt-3 text-2xl font-medium tracking-[-0.02em]">{t}</h2>
              <p className="mt-2 max-w-[38ch] text-ink/65">{d}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
