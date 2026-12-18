// The problem, and the proof strip. Wording and numbers from the team's
// Dec 13, 2026 landing-page kit (sections 2 and 3); the strip matches the video.
// Keep "3.9 times the odds" (never "more likely"), and keep "simulated".
const PROBLEM = [
  {
    v: '2,400',
    unit: 'years',
    k: 'Judged by eye since Hippocrates',
    d: 'Clubbing: the fingertip swells until the small dip at the base of the nail disappears.',
  },
  {
    v: '3.9×',
    unit: 'the odds',
    k: 'Of lung cancer when the depth ratio is over 1.0',
    d: 'The depth ratio is one of the three signs the app measures (Myers & Farquhar, JAMA 2001).',
  },
  {
    v: '0.39–0.90',
    unit: 'kappa',
    k: 'Doctors’ bedside agreement',
    d: 'Fair to excellent. The JAMA review calls early cases “often a source of debate”.',
  },
  {
    v: '168° / 176°',
    unit: '',
    k: 'Healthy nail angle vs the limit',
    d: 'Healthy fingers stay at or under 176°. That gap is hard to judge by eye, but easy for a camera to measure.',
  },
];

const PROOF = [
  { v: '931', k: 'Finger measurements', d: '139 real photos + 792 simulated' },
  { v: '168.5° vs 168.3°', k: 'Our healthy average vs The Lancet, 1976', d: 'Nail angle, averaged per volunteer' },
  { v: '0 flagged', k: 'Healthy photos that passed every check', d: 'Light to brown skin' },
  { v: '120 / 120', k: 'Simulated clubbed fingers flagged', d: 'Real clubbed fingers come next' },
];

export default function WhyItMatters() {
  return (
    <section id="why" aria-labelledby="why-title" className="bg-black px-5 py-24 text-[#F2F7F6] md:px-10 md:py-32">
      <div className="mx-auto max-w-[1200px]">
        <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-[#56B6C6]">Why it matters</p>
        <h2 id="why-title" className="mt-3 max-w-[20ch] text-[clamp(2rem,4.4vw,3.5rem)] font-medium leading-[0.95] tracking-tightest">
          A sign of serious disease, still judged by eye.
        </h2>
        <p className="mt-5 max-w-[60ch] text-[15px] leading-relaxed text-white/70 md:text-[17px]">
          Hippocrates described clubbing about 2,400 years ago. It can be a sign of lung cancer, other
          lung disease and heart disease (Sarkar et al., Lung India 2012; StatPearls, “Nail Clubbing”),
          yet it’s still judged by eye.
        </p>

        <dl className="mt-12 grid gap-px overflow-hidden rounded-[18px] border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
          {PROBLEM.map((s) => (
            <div key={s.k} className="flex flex-col bg-[#0B0F11] p-6">
              <dt className="order-2 mt-3 text-[15px] font-medium leading-snug">{s.k}</dt>
              <dd className="order-1 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="tabular text-[clamp(1.9rem,3.4vw,2.6rem)] font-medium leading-none tracking-[-0.03em]">{s.v}</span>
                {s.unit && <span className="font-mono text-[12px] uppercase tracking-[0.12em] text-white/55">{s.unit}</span>}
              </dd>
              <dd className="order-3 mt-2 text-[14px] leading-relaxed text-white/60">{s.d}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-16 border-t border-white/10 pt-10">
          <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-[#56B6C6]">What we’ve measured so far</p>
          <dl className="mt-6 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {PROOF.map((p) => (
              <div key={p.k} className="border-l-2 border-[#56B6C6]/50 pl-4">
                <dd className="tabular text-[clamp(1.6rem,2.6vw,2.1rem)] font-medium leading-none tracking-[-0.02em]">{p.v}</dd>
                <dt className="mt-2 text-[15px] leading-snug text-white/85">{p.k}</dt>
                <dd className="mt-1 text-[13px] text-white/55">{p.d}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
