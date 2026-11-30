import { useEffect } from 'react';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Nav from './components/Nav.jsx';
import ClipIntro from './components/intro/ClipIntro.jsx';
import Hero from './components/hero/Hero.jsx';
import Flythrough from './components/flythrough/Flythrough.jsx';
import ProductFlip from './components/flip/ProductFlip.jsx';
import ParticleFinger from './components/particles/ParticleFinger.jsx';
import GenieFeatures from './components/genie/GenieFeatures.jsx';
import CylinderCarousel from './components/carousel/CylinderCarousel.jsx';
import BlueprintHUD from './components/hud/BlueprintHUD.jsx';
import MomentumField from './components/physics/MomentumField.jsx';
import Tunnel from './components/tunnel/Tunnel.jsx';
import { useMotionPrefs } from './lib/useMotionPrefs.js';
import { setLenis } from './lib/scroll.js';

gsap.registerPlugin(ScrollTrigger);

export default function App() {
  const { reduced, coarse } = useMotionPrefs();

  // Lenis drives scroll; GSAP's ticker drives Lenis so ScrollTrigger stays in sync.
  // Off under reduced motion; touch keeps native scrolling.
  useEffect(() => {
    if (reduced) return undefined;
    const lenis = new Lenis({ duration: 1.1, smoothWheel: true, syncTouch: false });
    setLenis(lenis);
    lenis.on('scroll', ScrollTrigger.update);
    const raf = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    // in-page anchors go through Lenis
    const onClick = (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute('href');
      const el = id.length > 1 && document.querySelector(id);
      if (el) {
        e.preventDefault();
        lenis.scrollTo(el, { offset: 0 });
      }
    };
    document.addEventListener('click', onClick);
    return () => {
      document.removeEventListener('click', onClick);
      gsap.ticker.remove(raf);
      lenis.destroy();
      setLenis(null);
    };
  }, [reduced]);

  // Pins change page height: recompute once fonts and layout settle
  useEffect(() => {
    const refresh = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(refresh);
    const t = setTimeout(refresh, 600);
    return () => clearTimeout(t);
  }, [reduced]);

  return (
    <>
      <Nav reduced={reduced} />
      <main>
        <ClipIntro reduced={reduced} />
        <Hero reduced={reduced} coarse={coarse} />
        <Flythrough reduced={reduced} />
        <ProductFlip reduced={reduced} />
        <ParticleFinger reduced={reduced} coarse={coarse} />
        <GenieFeatures reduced={reduced} />
        <CylinderCarousel reduced={reduced} />
        <BlueprintHUD reduced={reduced} />
        <MomentumField reduced={reduced} />
        <Tunnel reduced={reduced} />
      </main>
      <footer className="bg-[#061015] px-5 pb-10 md:px-10">
        <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-3 border-t border-[#5EF2DE]/15 pt-6 font-mono text-[10px] uppercase tracking-[0.14em] text-[#D9E6E4]/45 md:flex-row">
          <span>Nail Vitals · Screening aid, not a diagnostic device</span>
          <span>Processing on device with Apple Vision</span>
        </div>
      </footer>
    </>
  );
}
