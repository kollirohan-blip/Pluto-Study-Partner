import { useEffect } from 'react';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Nav from './components/Nav.jsx';
import Tunnel from './components/tunnel/Tunnel.jsx';
import MomentumField from './components/physics/MomentumField.jsx';
import ScanVideo from './components/ScanVideo.jsx';
import Hero from './components/hero/Hero.jsx';
import Flythrough from './components/flythrough/Flythrough.jsx';
import ProductFlip from './components/flip/ProductFlip.jsx';
import Evidence from './components/sections/Evidence.jsx';
import BlueprintHUD from './components/hud/BlueprintHUD.jsx';
import Limitations from './components/sections/Limitations.jsx';
import GenieFeatures from './components/genie/GenieFeatures.jsx';
import Close from './components/sections/Close.jsx';
import WhyItMatters from './components/sections/WhyItMatters.jsx';
import Tech from './components/sections/Tech.jsx';
import Features from './components/sections/Features.jsx';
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

  // Tunnel intro, then the kit's order: hero, how it works, trust, evidence,
  // your data, limitations, what's next, team, shapes + closing CTA.
  return (
    <>
      <Nav />
      <ScanVideo />
      <main id="top">
        <Tunnel reduced={reduced} />
        <Hero reduced={reduced} coarse={coarse} />
        <WhyItMatters />
        <Flythrough reduced={reduced} />
        <ProductFlip reduced={reduced} />
        <Tech />
        <Evidence />
        <BlueprintHUD />
        <Features />
        <Limitations />
        <GenieFeatures reduced={reduced} />
      </main>
      <Close>
        <MomentumField reduced={reduced} />
      </Close>
    </>
  );
}
