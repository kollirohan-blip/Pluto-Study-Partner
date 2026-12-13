const THROWN_OFF = [
  ['A bent finger', 'Curled toward the palm reads lower; bent back reads higher.', true],
  ['A hand turned toward the camera', 'It can hide the dip.', true],
  ['A background close to your skin colour', 'Wood or beige, for example. Use a plain light wall or white paper.', true],
  ['Blur, dim light or harsh shadows', 'There’s a light in the camera’s menu.', false],
  ['Camera distance', 'It shifts the angle slightly. The guide sets the framing.', false],
];

export default function Limitations() {
  return (
    <section id="good-to-know" aria-labelledby="limits-title" className="border-t border-white/10 bg-black px-5 py-24 text-[#F2F7F6] md:px-10 md:py-32">
      <div className="mx-auto grid max-w-[1200px] gap-12 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-[#56B6C6]">Good to know</p>
          <h2 id="limits-title" className="mt-3 max-w-[14ch] text-[clamp(2rem,4.4vw,3.5rem)] font-medium leading-[0.95] tracking-tightest">
            Limitations, said plainly.
          </h2>
          <div className="mt-8 space-y-5 text-[15px] leading-relaxed text-white/75 md:text-[16px]">
            <p>
              <span className="font-medium text-white">Not tested yet:</span> people with clubbing, artificial
              nails, other iPhone models, darker skin tones and a wide range of nail shapes. Volunteers so far
              range from light to brown skin.
            </p>
            <p>
              <span className="font-medium text-white">It’s a screening aid.</span> It doesn’t diagnose
              anything, and only a doctor can say what a result means. Clubbing has many causes, and some
              people are born with it.
            </p>
          </div>
        </div>
        <div>
          <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-[#56B6C6]">A scan can be thrown off by</p>
          <ul className="mt-4 divide-y divide-white/10 border-y border-white/10">
            {THROWN_OFF.map(([t, d, checked]) => (
              <li key={t} className="flex items-start justify-between gap-6 py-4">
                <div>
                  <p className="text-[16px] font-medium">{t}</p>
                  <p className="mt-1 text-[14px] text-white/60">{d}</p>
                </div>
                {checked && (
                  <span className="mt-0.5 shrink-0 rounded-full bg-[#56B6C6]/15 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.1em] text-[#7FD0DC]">
                    The app checks this
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
