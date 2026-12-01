// Numbers quoted exactly from the team's report (section 5, "Evidence").
const STATS = [
  { v: '81', unit: 'of 100', k: 'Healthy-volunteer photos measured', d: 'None flagged. 23 sessions over 8 days.' },
  { v: '166°', unit: 'average', k: 'Typical nail angle, 4 people', d: 'In line with the published 168° (Bentley 1976).' },
  { v: '±3°', unit: 'day to day', k: 'Repeatability, nail angle', d: 'How far a scan of the same finger usually lands from that person’s average.' },
  { v: '11', unit: 'steps', k: 'Designed shapes, healthy → clubbed', d: 'In a computer simulation, shapes were flagged where the published limits say they should be.' },
];

const NOT_YET = [
  'People with clubbing',
  'Review with clinicians',
  'A range of skin tones and nail shapes',
  'Other iPhone models',
];

export default function Evidence() {
  return (
    <section id="evidence" aria-labelledby="evidence-title" className="bg-black px-5 py-24 text-[#F2F7F6] md:px-10 md:py-32">
      <div className="mx-auto max-w-[1200px]">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#56B6C6]">What we’ve tested so far</p>
        <h2 id="evidence-title" className="mt-3 max-w-[20ch] text-[clamp(2rem,4.4vw,3.5rem)] font-medium leading-[0.95] tracking-tightest">
          The evidence so far, and what it doesn’t show.
        </h2>
        <p className="mt-5 max-w-[56ch] text-[15px] leading-relaxed text-white/70 md:text-[17px]">
          Nail Vitals is in development. Here’s the evidence so far, and what it does and doesn’t show.
        </p>

        <dl className="mt-12 grid gap-px overflow-hidden rounded-[18px] border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.k} className="flex flex-col bg-[#0B0F11] p-6">
              <dt className="order-2 mt-3 text-[15px] font-medium leading-snug">{s.k}</dt>
              <dd className="order-1 flex items-baseline gap-2">
                <span className="tabular text-[clamp(2.2rem,4vw,3rem)] font-medium leading-none tracking-[-0.03em]">{s.v}</span>
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-white/45">{s.unit}</span>
              </dd>
              <dd className="order-3 mt-2 text-[14px] leading-relaxed text-white/60">{s.d}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-8 rounded-[18px] border border-[#D9A441]/30 bg-[#1A1408] p-6 md:p-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#E3B65A]">Not yet tested</p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {NOT_YET.map((n) => (
              <li key={n} className="rounded-full border border-[#D9A441]/30 bg-black px-4 py-2 text-[14px] text-white/85">
                {n}
              </li>
            ))}
          </ul>
          <p className="mt-5 max-w-[60ch] text-[15px] leading-relaxed text-white/75">
            That’s the next stage. Until then, Nail Vitals makes no accuracy claim for detecting clubbing.
          </p>
        </div>
      </div>
    </section>
  );
}
