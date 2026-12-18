// Features the video didn't show: the team's Dec 13, 2026 kit, sections 4.6 and 9.
const FEATURES = [
  ['Voice coach and haptics', 'Spoken guidance while you line up, and a buzz when the finger locks.'],
  ['Built-in light', 'The camera menu has a light for dim rooms.'],
  ['Highlights', 'Notes on the Summary, such as when a reading is outside your usual range. Written by fixed rules, not AI, so they can’t make things up.'],
  ['Reminders that follow your result', '2 weeks after Typical, the next day after Measure again.'],
  ['Every limit links to its source', 'Inside the app, each limit links to the study it comes from.'],
  ['Choose your finger', 'Left or right index, and keep using the same one to build a trend.'],
  ['Looks', 'Automatic, White and a pure-black Dark mode, in an Apple Health-style layout with three tabs: Summary, Browse and Ask.'],
  ['Accessibility', 'VoiceOver labels, Reduce Motion, layouts that work at the largest text size, and every colour passes a 4.5:1 contrast check. Results never rely on colour alone.'],
];

export default function Features() {
  return (
    <section id="features" aria-labelledby="features-title" className="border-t border-white/10 bg-black px-5 py-24 text-[#F2F7F6] md:px-10 md:py-32">
      <div className="mx-auto max-w-[1200px]">
        <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-[#56B6C6]">Also in the app</p>
        <h2 id="features-title" className="mt-3 max-w-[18ch] text-[clamp(2rem,4.4vw,3.5rem)] font-medium leading-[0.95] tracking-tightest">
          What the video didn’t have time to show.
        </h2>

        <div className="mt-12 grid gap-6 rounded-[18px] border border-[#56B6C6]/30 bg-[#0B1416] p-6 md:grid-cols-[auto_1fr] md:items-center md:gap-10 md:p-8">
          <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-[#7FD0DC]">Ask the AI</p>
          <p className="max-w-[62ch] text-[17px] leading-relaxed text-white/85 md:text-[19px]">
            Ask about your result and get a plain-language answer. It explains and never diagnoses, and it
            gets your numbers, never a photo.
          </p>
        </div>

        <ul className="mt-5 grid gap-px overflow-hidden rounded-[18px] border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(([t, d]) => (
            <li key={t} className="bg-[#0B0F11] p-6">
              <p className="text-[16px] font-medium leading-snug">{t}</p>
              <p className="mt-2 text-[14px] leading-relaxed text-white/60">{d}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
