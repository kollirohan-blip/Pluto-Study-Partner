import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const NODES = [
  { id: 'motion', label: 'CoreMotion level', sub: 'Device tilt gate', area: 'motion', side: true },
  { id: 'camera', label: 'Camera feed', sub: 'Side-view frame', area: 'camera' },
  { id: 'pose', label: 'Apple Vision hand pose', sub: '21 joint landmarks', area: 'pose' },
  { id: 'contour', label: 'Contour extraction', sub: 'Nail plate, fold, pad', area: 'contour' },
  { id: 'math', label: 'Lovibond & DP/IP math', sub: 'Angle + depth ratio', area: 'math' },
  { id: 'store', label: 'Local storage', sub: 'Encrypted on device', area: 'store' },
  { id: 'notify', label: 'Checkup scheduler', sub: 'Local notifications', area: 'notify', side: true },
];
const EDGES = [
  ['motion', 'camera'],
  ['camera', 'pose'],
  ['pose', 'contour'],
  ['contour', 'math'],
  ['math', 'store'],
  ['store', 'notify'],
];
const BADGES = [
  { v: '<50 ms', k: 'Inference per frame' },
  { v: '100%', k: 'On-device processing' },
  { v: '0', k: 'Cloud uploads' },
];

export default function BlueprintHUD({ reduced }) {
  const wrap = useRef(null);
  const nodeEls = useRef({});
  const [paths, setPaths] = useState([]);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [hover, setHover] = useState(null);
  const frameRef = useRef(null);
  const msRef = useRef(null);

  // Orthogonal connectors measured from the laid-out nodes
  useLayoutEffect(() => {
    const el = wrap.current;
    const measure = () => {
      const base = el.getBoundingClientRect();
      setBox({ w: base.width, h: base.height });
      const rect = (id) => {
        const r = nodeEls.current[id].getBoundingClientRect();
        return { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height };
      };
      const out = EDGES.map(([a, b]) => {
        const A = rect(a), B = rect(b);
        const ac = { x: A.x + A.w / 2, y: A.y + A.h / 2 };
        const bc = { x: B.x + B.w / 2, y: B.y + B.h / 2 };
        let d;
        if (Math.abs(ac.y - bc.y) < 4) {
          d = `M${A.x + A.w} ${ac.y} H${B.x}`;
        } else if (Math.abs(ac.x - bc.x) < 4) {
          d = ac.y < bc.y ? `M${ac.x} ${A.y + A.h} V${B.y}` : `M${ac.x} ${A.y} V${B.y + B.h}`;
        } else {
          const sy = ac.y < bc.y ? A.y + A.h : A.y;
          const ey = ac.y < bc.y ? B.y : B.y + B.h;
          const my = (sy + ey) / 2;
          d = `M${ac.x} ${sy} V${my} H${bc.x} V${ey}`;
        }
        return { id: `${a}-${b}`, a, b, d };
      });
      setPaths(out);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, []);

  // live-style telemetry ticker
  useEffect(() => {
    if (reduced) return undefined;
    let frame = 412;
    let visible = false;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(wrap.current);
    const id = setInterval(() => {
      if (!visible) return;
      frame += 1;
      if (frameRef.current) frameRef.current.textContent = String(frame).padStart(5, '0');
      if (msRef.current) msRef.current.textContent = `${31 + Math.round(Math.random() * 15)} ms`;
    }, 120);
    return () => {
      clearInterval(id);
      io.disconnect();
    };
  }, [reduced]);

  const lit = (a, b) => hover && (a === hover || b === hover);
  const nodeLit = (id) => hover && (id === hover || EDGES.some(([a, b]) => (a === hover && b === id) || (b === hover && a === id)));

  return (
    <section
      id="under-the-hood"
      aria-labelledby="hud-title"
      className="relative overflow-hidden px-5 py-24 text-[#D9E6E4] md:px-10 md:py-32"
      style={{
        backgroundColor: '#0B0E10',
        backgroundImage:
          'linear-gradient(to right, rgba(94,242,222,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(94,242,222,0.06) 1px, transparent 1px), linear-gradient(to right, rgba(94,242,222,0.025) 1px, transparent 1px), linear-gradient(to bottom, rgba(94,242,222,0.025) 1px, transparent 1px)',
        backgroundSize: '96px 96px, 96px 96px, 16px 16px, 16px 16px',
      }}
    >
      <div className="mx-auto max-w-[1300px]">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#5EF2DE]/80">Under the hood · SYS-01</p>
            <h2 id="hud-title" className="mt-3 max-w-[16ch] text-[clamp(2rem,4.4vw,3.5rem)] font-medium leading-[0.95] tracking-tightest text-[#F2F7F6]">
              One pipeline, start to finish on your phone.
            </h2>
          </div>
          <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-[10px] border border-[#5EF2DE]/20 bg-[#5EF2DE]/20 font-mono">
            {BADGES.map((b) => (
              <div key={b.k} className="bg-[#0B0E10] px-4 py-3 md:px-6">
                <dd className="tabular text-[22px] font-medium text-[#F2F7F6] md:text-[26px]">{b.v}</dd>
                <dt className="mt-1 text-[9.5px] uppercase tracking-[0.14em] text-[#D9E6E4]/55">{b.k}</dt>
              </div>
            ))}
          </dl>
        </div>

        {/* Diagram */}
        <div
          ref={wrap}
          className="relative mt-14 grid gap-x-6 gap-y-10 md:gap-y-14"
          style={{
            gridTemplateAreas: undefined,
          }}
          onMouseLeave={() => setHover(null)}
        >
          <svg className="pointer-events-none absolute inset-0" width={box.w} height={box.h} aria-hidden="true">
            {paths.map((p) => (
              <g key={p.id}>
                <path d={p.d} fill="none" stroke={lit(p.a, p.b) ? '#5EF2DE' : 'rgba(94,242,222,0.28)'} strokeWidth={lit(p.a, p.b) ? 2 : 1} />
                <path
                  d={p.d}
                  fill="none"
                  stroke={lit(p.a, p.b) ? '#F2F7F6' : '#5EF2DE'}
                  strokeWidth="2"
                  strokeDasharray="2 22"
                  strokeLinecap="round"
                  opacity={hover && !lit(p.a, p.b) ? 0.15 : 0.9}
                  style={reduced ? undefined : { animation: `nvDash ${lit(p.a, p.b) ? 0.5 : 1.4}s linear infinite` }}
                />
              </g>
            ))}
          </svg>

          <div className="hud-grid relative">
            {NODES.map((n, i) => (
              <button
                key={n.id}
                type="button"
                ref={(el) => (nodeEls.current[n.id] = el)}
                onMouseEnter={() => setHover(n.id)}
                onFocus={() => setHover(n.id)}
                onBlur={() => setHover(null)}
                style={{ gridArea: n.area }}
                className={`group relative z-10 rounded-[10px] border bg-[#0F1417] p-4 text-left transition-all duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5EF2DE] ${
                  nodeLit(n.id)
                    ? 'border-[#5EF2DE] shadow-[0_0_0_4px_rgba(94,242,222,0.08),0_0_40px_-10px_rgba(94,242,222,0.6)]'
                    : hover
                      ? 'border-[#5EF2DE]/15 opacity-60'
                      : 'border-[#5EF2DE]/25'
                } ${n.side ? 'border-dashed' : ''}`}
                aria-label={`${n.label}: ${n.sub}`}
              >
                <span className="flex items-center justify-between font-mono text-[9.5px] tracking-[0.16em] text-[#5EF2DE]/70">
                  <span>{n.side ? 'AUX' : `N-0${NODES.filter((x) => !x.side).indexOf(n) + 1}`}</span>
                  <span className={`h-1.5 w-1.5 rounded-full ${nodeLit(n.id) ? 'bg-[#5EF2DE]' : 'bg-[#5EF2DE]/40'}`} />
                </span>
                <span className="mt-3 block text-[15px] font-medium leading-tight text-[#F2F7F6]">{n.label}</span>
                <span className="mt-1 block font-mono text-[10.5px] tracking-[0.06em] text-[#D9E6E4]/55">{n.sub}</span>
                {i === 2 && (
                  <span className="mt-3 block font-mono text-[10px] tracking-[0.08em] text-[#5EF2DE]">
                    FRAME <span ref={frameRef} className="tabular">00412</span> · <span ref={msRef} className="tabular">38 ms</span>
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-10 max-w-[60ch] font-mono text-[11px] leading-relaxed tracking-[0.04em] text-[#D9E6E4]/50">
          Hover or tab through a node to trace its connections. Inference time is the per-frame budget on
          recent iPhones; nothing in this pipeline makes a network request.
        </p>
      </div>
    </section>
  );
}
