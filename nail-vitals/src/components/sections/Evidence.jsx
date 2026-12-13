// The data, from the team's Dec 13, 2026 landing-page kit (section 7), which
// matches the RSQ video and the Dec 7 re-run of every photo. Kit rules: no ±
// figures, no number of volunteers, and the clubbed fingers are always "simulated".
const HEALTHY = [
  '139 photos of healthy volunteers’ fingers, collected from late September to late November 2026.',
  '84 passed every check, and none were flagged (83 Typical, 1 Measure again).',
  '2 of 2 would-be false alarms caught: the only two photos that would have read “worth discussing” had a turned hand and a bent, turned finger. The checks caught both and asked for retakes.',
  'Matches the medical literature: nail angle 168.5° averaged per volunteer (published 168.3°), fingertip angle 178.2° (published 178.9°), thickness ratio 0.82 (limit 1.0).',
  'Every checked reading was under all three limits. The highest nail angle was 173.3°, under 176°.',
  'Skin tones from light to brown on the dermatology ITA° scale, measured from a patch of finger skin in each photo. No photo that passed the checks was flagged at any skin tone. (Phone photos aren’t colour-calibrated, so these values are approximate.)',
];

const SIMULATED = [
  '792 simulated fingers: a healthy finger design morphed into a fully clubbed one in 11 steps (693 outline versions, plus 99 rendered photos run through the full Apple Vision pipeline).',
  'All 96 simulated healthy fingers read Typical. All 120 simulated clubbed fingers were flagged.',
  'Within 0.3° of the true angle on average, and the answer switches where the published limits say it should.',
];

const NOT_YET = [
  'People with clubbing',
  'Review with clinicians',
  'Darker skin tones',
  'A wide range of nail shapes',
  'Other iPhone models',
];

function Panel({ eyebrow, big, unit, items }) {
  return (
    <div className="flex flex-col rounded-[18px] border border-white/10 bg-[#0B0F11] p-6 md:p-8">
      <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-[#56B6C6]">{eyebrow}</p>
      <p className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="tabular text-[clamp(2.2rem,4vw,3rem)] font-medium leading-none tracking-[-0.03em]">{big}</span>
        <span className="text-[15px] text-white/70">{unit}</span>
      </p>
      <ul className="mt-6 space-y-3 border-t border-white/10 pt-5">
        {items.map((t) => (
          <li key={t} className="flex gap-3 text-[15px] leading-relaxed text-white/75">
            <span className="mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-full bg-[#56B6C6]" aria-hidden="true" />
            <span>{t}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Evidence() {
  return (
    <section id="evidence" aria-labelledby="evidence-title" className="bg-black px-5 py-24 text-[#F2F7F6] md:px-10 md:py-32">
      <div className="mx-auto max-w-[1200px]">
        <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-[#56B6C6]">Our research</p>
        <h2 id="evidence-title" className="mt-3 max-w-[20ch] text-[clamp(2rem,4.4vw,3.5rem)] font-medium leading-[0.95] tracking-tightest">
          The evidence so far, and what it doesn’t show.
        </h2>
        <p className="mt-5 max-w-[60ch] text-[15px] leading-relaxed text-white/70 md:text-[17px]">
          Nail Vitals is in development. These numbers come from the Dec 7, 2026 re-run of every photo,
          and they match the video. So far they come from healthy volunteers and simulated fingers.
        </p>

        <div className="mt-12 grid gap-5 lg:grid-cols-2">
          <Panel eyebrow="Healthy volunteers" big="0 flagged" unit="84 of 139 photos passed every check" items={HEALTHY} />
          <Panel eyebrow="Healthy to clubbed, step by step (simulated)" big="120 / 120" unit="simulated clubbed fingers flagged" items={SIMULATED} />
        </div>

        <div className="mt-8 rounded-[18px] border border-[#D9A441]/30 bg-[#1A1408] p-6 md:p-8">
          <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-[#E3B65A]">Not yet tested</p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {NOT_YET.map((n) => (
              <li key={n} className="rounded-full border border-[#D9A441]/30 bg-black px-4 py-2 text-[14px] text-white/85">
                {n}
              </li>
            ))}
          </ul>
          <p className="mt-5 max-w-[60ch] text-[15px] leading-relaxed text-white/75">
            Clinical testing on people with clubbing, alongside a doctor, is the next stage. Until then,
            Nail Vitals makes no accuracy claim for detecting clubbing.
          </p>
        </div>
      </div>
    </section>
  );
}
