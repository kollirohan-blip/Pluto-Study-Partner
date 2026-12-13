import { useLayoutEffect, useRef, useState } from 'react';

// Where data goes, in the wording of the team's Dec 13, 2026 kit (section 8):
// "Photos never leave your phone", never "nothing leaves the device" (Ask uses a server).
const NODES = [
  { id: 'camera', label: 'Camera', sub: '3 side photos', area: 'camera' },
  { id: 'pose', label: 'Apple Vision hand pose', sub: 'Finds the raised index finger (21 joints)', area: 'pose' },
  { id: 'outline', label: 'Subject outline', sub: 'Apple Vision traces the finger', area: 'outline' },
  { id: 'signs', label: 'Three signs + six checks', sub: 'The app’s own geometry', area: 'signs' },
  { id: 'store', label: 'Saved on this iPhone', sub: 'Numbers only: readings, checks, date, finger', area: 'store' },
  { id: 'discard', label: 'Photos never leave', sub: 'Measured on the iPhone, then not kept', area: 'discard', aux: true },
  { id: 'share', label: 'Share with your doctor', sub: 'One tap, when you choose. Numbers, never a photo.', area: 'share', aux: true, leaves: true, tag: 'LEAVES PHONE · WHEN YOU TAP' },
  { id: 'ask', label: 'Ask (optional)', sub: 'Question + numbers to Gemini via our server. Never a photo.', area: 'ask', aux: true, leaves: true },
];
const EDGES = [
  ['camera', 'pose'],
  ['pose', 'outline'],
  ['outline', 'signs'],
  ['signs', 'store'],
  ['outline', 'discard'],
  ['store', 'share'],
  ['store', 'ask'],
];
const BADGES = [
  { v: 'On iPhone', k: 'Measuring needs no internet' },
  { v: 'No account', k: 'Delete any result, or everything' },
  { v: 'Never a photo', k: 'Leaves the phone, even with Ask' },
];

export default function BlueprintHUD() {
  const wrap = useRef(null);
  const nodeEls = useRef({});
  const [paths, setPaths] = useState([]);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [hover, setHover] = useState(null);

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
      setPaths(
        EDGES.map(([a, b]) => {
          const A = rect(a), B = rect(b);
          const ac = { x: A.x + A.w / 2, y: A.y + A.h / 2 };
          const bc = { x: B.x + B.w / 2, y: B.y + B.h / 2 };
          let d;
          if (Math.abs(ac.y - bc.y) < 4) d = `M${A.x + A.w} ${ac.y} H${B.x}`;
          else if (Math.abs(ac.x - bc.x) < 4) d = ac.y < bc.y ? `M${ac.x} ${A.y + A.h} V${B.y}` : `M${ac.x} ${A.y} V${B.y + B.h}`;
          else {
            const sy = ac.y < bc.y ? A.y + A.h : A.y;
            const ey = ac.y < bc.y ? B.y : B.y + B.h;
            const my = (sy + ey) / 2;
            d = `M${ac.x} ${sy} V${my} H${bc.x} V${ey}`;
          }
          const leaves = NODES.find((n) => n.id === b)?.leaves;
          return { id: `${a}-${b}`, a, b, d, leaves };
        }),
      );
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, []);

  const lit = (a, b) => hover && (a === hover || b === hover);
  const nodeLit = (id) => hover && (id === hover || EDGES.some(([a, b]) => (a === hover && b === id) || (b === hover && a === id)));

  return (
    <section
      id="privacy"
      aria-labelledby="hud-title"
      className="relative overflow-hidden px-5 py-24 text-[#D9E6E4] md:px-10 md:py-32"
      style={{
        backgroundColor: '#000000',
        backgroundImage:
          'linear-gradient(to right, rgba(94,242,222,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(94,242,222,0.06) 1px, transparent 1px), linear-gradient(to right, rgba(94,242,222,0.025) 1px, transparent 1px), linear-gradient(to bottom, rgba(94,242,222,0.025) 1px, transparent 1px)',
        backgroundSize: '96px 96px, 96px 96px, 16px 16px, 16px 16px',
      }}
    >
      <div className="mx-auto max-w-[1300px]">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-[#5EF2DE]/80">Your data</p>
            <h2 id="hud-title" className="mt-3 max-w-[16ch] text-[clamp(2rem,4.4vw,3.5rem)] font-medium leading-[0.95] tracking-tightest text-[#F2F7F6]">
              Measured on your iPhone. Photos stay there.
            </h2>
          </div>
          <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-[10px] border border-[#5EF2DE]/20 bg-[#5EF2DE]/20 font-mono">
            {BADGES.map((b) => (
              <div key={b.k} className="bg-black px-4 py-3 md:px-6">
                <dd className="text-[15px] font-medium text-[#F2F7F6] md:text-[18px]">{b.v}</dd>
                <dt className="mt-1 text-[12px] uppercase tracking-[0.12em] text-[#D9E6E4]/65">{b.k}</dt>
              </div>
            ))}
          </dl>
        </div>

        <div ref={wrap} className="relative mt-14" onMouseLeave={() => setHover(null)}>
          <svg className="pointer-events-none absolute inset-0" width={box.w} height={box.h} aria-hidden="true">
            {paths.map((p) => {
              const col = p.leaves ? '#FFB547' : '#5EF2DE';
              return (
                <g key={p.id}>
                  <path d={p.d} fill="none" stroke={lit(p.a, p.b) ? col : p.leaves ? 'rgba(255,181,71,0.4)' : 'rgba(94,242,222,0.28)'} strokeWidth={lit(p.a, p.b) ? 2 : 1} strokeDasharray={p.leaves ? '5 5' : undefined} />
                  <path
                    d={p.d}
                    fill="none"
                    stroke={lit(p.a, p.b) ? '#F2F7F6' : col}
                    strokeWidth="2"
                    strokeDasharray="2 22"
                    strokeLinecap="round"
                    opacity={hover && !lit(p.a, p.b) ? 0.15 : 0.85}
                    style={{ animation: `nvDash ${lit(p.a, p.b) ? 0.5 : 1.4}s linear infinite` }}
                  />
                </g>
              );
            })}
          </svg>

          <div className="hud-grid relative">
            {NODES.map((n) => (
              <button
                key={n.id}
                type="button"
                ref={(el) => (nodeEls.current[n.id] = el)}
                onMouseEnter={() => setHover(n.id)}
                onFocus={() => setHover(n.id)}
                onBlur={() => setHover(null)}
                style={{ gridArea: n.area }}
                className={`relative z-10 rounded-[10px] border bg-[#0F1417] p-4 text-left transition-all duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5EF2DE] ${
                  nodeLit(n.id)
                    ? n.leaves
                      ? 'border-[#FFB547] shadow-[0_0_40px_-10px_rgba(255,181,71,0.6)]'
                      : 'border-[#5EF2DE] shadow-[0_0_0_4px_rgba(94,242,222,0.08),0_0_40px_-10px_rgba(94,242,222,0.6)]'
                    : hover
                      ? 'border-[#5EF2DE]/15 opacity-60'
                      : n.leaves
                        ? 'border-[#FFB547]/40'
                        : 'border-[#5EF2DE]/25'
                } ${n.aux ? 'border-dashed' : ''}`}
                aria-label={`${n.label}: ${n.sub}`}
              >
                <span className={`font-mono text-[12px] tracking-[0.16em] ${n.leaves ? 'text-[#FFB547]' : 'text-[#5EF2DE]/70'}`}>
                  {n.tag || (n.leaves ? 'LEAVES PHONE · OPTIONAL' : 'ON iPHONE')}
                </span>
                <span className="mt-3 block text-[15px] font-medium leading-tight text-[#F2F7F6]">{n.label}</span>
                <span className="mt-1 block font-mono text-[12px] leading-snug tracking-[0.04em] text-[#D9E6E4]/65">{n.sub}</span>
              </button>
            ))}
          </div>
        </div>

        <p className="mt-10 max-w-[64ch] text-[14px] leading-relaxed text-[#D9E6E4]/60">
          Photos never leave your phone: they’re measured on the iPhone, and only the numbers are saved.
          There’s no account to sign up for, and you can delete any result, or everything, in Settings.
          If you use Ask, your question and numbers go to Gemini through the team’s server, never a photo.
          Highlights are written by fixed rules, not AI, so they can’t make things up. Every result says
          “A screening aid, not a diagnosis,” and a big change asks for another assessment, not a
          diagnosis. Hover or tab through a step to trace where its data goes.
        </p>
      </div>
    </section>
  );
}
