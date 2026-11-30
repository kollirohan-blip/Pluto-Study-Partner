# Nail Vitals: landing page

Page order: clip-path intro → fluid-reveal hero → 3D flythrough (How it works) → 3D product flip → particle fingertip → Genie feature cards → cylinder carousel → blueprint HUD → momentum field → hyperspace tunnel → CTA.

WebGL sections (`phoneScene`, `particleScene`, `physicsScene`, `tunnelScene`, `FluidReveal`) share one lazy-loaded Three.js chunk, create their renderer only near the viewport (`useNearViewport`) and dispose it when scrolled away, so only one or two GL contexts are alive at a time. Flythrough, Genie, carousel, intro and HUD are CSS 3D / SVG / 2D canvas. Every section has a reduced-motion path; touch devices get lighter particle and body counts.

`npx vite build --config vite.single.config.js` produces a single inlined HTML build for sharing.

React + Vite + Tailwind landing page for Nail Vitals. This folder is self-contained and separate from the Pluto extension at the repo root.

```bash
cd nail-vitals
npm install
npm run dev      # http://localhost:5173
npm run build
```

## Hero: fluid diagnostic reveal

| Layer | What |
| --- | --- |
| L0 | Paper background + hairline grid |
| L1 | Diagnostic layer (`src/lib/drawDiagnostic.js`): wireframe finger mesh, Lovibond 162.4° measured arc vs the 180° clubbing threshold, DP/IP calipers, Vision landmarks, grid coordinates. Painted once into a 2D canvas. |
| L2 | Typography, rendered `text-white` with `mix-blend-difference`, so it reads as ink on paper and inverts to light wherever the dark layer is revealed. |

The finger geometry (`src/lib/fingerGeometry.js`) is shared by the light SVG outline and the diagnostic canvas, so both layers line up exactly.

**Reveal modes** (`src/components/hero/DiagnosticReveal.jsx`)

- **Fluid** (fine pointer, motion allowed, WebGL available): `src/lib/FluidReveal.js`. A half-resolution, half-float ping-pong sim holds velocity (RG) and density (B). Each frame does self-advection, viscosity, diffusion, frame-rate-independent decay, and a capsule splat along the cursor path whose injected mass scales with cursor speed. The display pass thresholds density like a metaball field (with simplex noise on the iso-level), refracts the diagnostic texture by the density gradient and velocity (with chromatic offset), and adds a meniscus rim. Three.js is lazy-loaded, so only this path downloads it.
- **Gradient** (touch / `prefers-reduced-motion` / no WebGL / context loss): the same canvas is shown through a CSS `radial-gradient` mask that follows the pointer or touch. Touch devices get a resting lens on the nail fold.

The sim pauses when off-screen (IntersectionObserver), skips GPU work once the field has drained and the cursor is idle, and caps DPR and sim resolution.

**Motion:** the GSAP intro timeline and ScrollTrigger scroll-out run only when motion is allowed (the scroll-out only at ≥1024px). Lenis runs off `gsap.ticker` and is disabled under reduced motion.
