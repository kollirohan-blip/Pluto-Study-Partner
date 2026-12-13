// How it works, technically: the team's Dec 13, 2026 kit, section 5.
const ROWS = [
  ['Finding the finger', 'Apple Vision hand pose tracks 21 joints of the hand live, on the iPhone.'],
  ['Tracing the outline', 'Apple’s on-device subject mask traces the finger’s edge in a crop around the finger.'],
  ['Measuring', 'The app’s own geometry finds the cuticle fold, the last finger joint’s crease and the nail’s free edge, then measures the three signs.'],
  ['Checks', 'Six quality checks run on every photo, each with a measured threshold. For example, the background contrast must be at least 24 on the CIELAB colour-difference scale.'],
  ['The answer', 'The middle of 3 readings, the 2-of-3 rule, and a “measure again” band near each limit.'],
  ['The AI assistant', 'A large language model (Gemini) behind the team’s own server. It receives your question and your numbers, never a photo. The key stays on the server, so users never need an account or an API key.'],
  ['Research tools', 'For the team’s studies: a study mode with participant codes, a model-finger mode for printed test fingers, and a test-capture mode.'],
];

const BUILT = [
  ['Swift + SwiftUI', 'for iOS 26'],
  ['~20,000', 'lines of Swift (app and testing tools)'],
  ['120+', 'commits'],
  ['~100', 'automated checks, plus a measurement regression test before every change'],
];

export default function Tech() {
  return (
    <section id="tech" aria-labelledby="tech-title" className="border-t border-white/10 bg-black px-5 py-24 text-[#F2F7F6] md:px-10 md:py-32">
      <div className="mx-auto grid max-w-[1200px] gap-12 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-[#56B6C6]">Under the hood</p>
          <h2 id="tech-title" className="mt-3 max-w-[14ch] text-[clamp(2rem,4.4vw,3.5rem)] font-medium leading-[0.95] tracking-tightest">
            How it works, technically.
          </h2>
          <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-6">
            {BUILT.map(([v, k]) => (
              <div key={v} className="border-t border-white/15 pt-3">
                <dt className="sr-only">{k}</dt>
                <dd className="tabular text-[22px] font-medium tracking-[-0.02em]">{v}</dd>
                <dd className="mt-1 text-[14px] leading-snug text-white/60">{k}</dd>
              </div>
            ))}
          </dl>
        </div>
        <dl className="divide-y divide-white/10 border-y border-white/10">
          {ROWS.map(([k, d]) => (
            <div key={k} className="grid gap-1 py-4 md:grid-cols-[11rem_1fr] md:gap-6">
              <dt className="text-[16px] font-medium">{k}</dt>
              <dd className="text-[15px] leading-relaxed text-white/70">{d}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
