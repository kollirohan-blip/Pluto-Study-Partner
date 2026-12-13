import { YOUTUBE_URL } from '../ScanVideo.jsx';

export default function Close({ children }) {
  return (
    <>
      <section id="team" aria-labelledby="team-title" className="bg-black px-5 pb-16 pt-4 text-[#F2F7F6] md:px-10">
        <div className="mx-auto flex max-w-[1200px] flex-col justify-between gap-5 border-t border-white/10 pt-12 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-[#56B6C6]">Team</p>
            <h2 id="team-title" className="mt-3 text-[clamp(1.8rem,3.4vw,2.8rem)] font-medium leading-[1] tracking-tightest">
              Rohan Kolli and Rohan Das
            </h2>
          </div>
          <p className="max-w-[44ch] text-[16px] leading-relaxed text-white/75">
            Built for HOSA Medical Innovation 2026–27. Passed the in-house round on Oct 20, 2026.
          </p>
        </div>
      </section>

      {children}

      <footer className="bg-black px-5 pb-10 md:px-10">
        <div className="mx-auto max-w-[1200px] border-t border-white/10 pt-6 font-mono text-[12px] uppercase leading-relaxed tracking-[0.1em] text-[#D9E6E4]/65">
          <p>Nail Vitals · A screening aid, not a diagnosis · Not yet on the App Store</p>
          <p className="mt-2">
            Pitch video:{' '}
            <a href={YOUTUBE_URL} target="_blank" rel="noopener noreferrer" className="normal-case text-[#7FD0DC] underline underline-offset-4 hover:text-white">
              youtu.be/6X2GG01MIgE
            </a>
          </p>
          <p className="mt-2 normal-case tracking-[0.02em]">
            Sources: Myers &amp; Farquhar, JAMA 2001; Bentley et al., Lancet 1976; Husarik et al., Swiss Med Wkly 2002; Regan et al., Lancet 1967; Sarkar et al., Lung India 2012
          </p>
        </div>
      </footer>
    </>
  );
}
