import { openScan } from '../ScanVideo.jsx';

export default function Close() {
  return (
    <>
      <section id="team" aria-labelledby="team-title" className="bg-paper px-5 pb-10 pt-4 md:px-10">
        <div className="mx-auto flex max-w-[1200px] flex-col justify-between gap-4 border-t border-ink/10 pt-10 md:flex-row md:items-baseline">
          <h2 id="team-title" className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink/55">Team</h2>
          <p className="max-w-[60ch] text-[16px] leading-relaxed text-ink/80">
            Built by <span className="font-medium text-ink">Rohan Kolli</span> and{' '}
            <span className="font-medium text-ink">Rohan Das</span> for HOSA Medical Innovation 2026–27.
            Passed the in-house round on Oct 20, 2026.
          </p>
        </div>
      </section>

      <section aria-labelledby="close-title" className="bg-[#061015] px-5 py-28 text-center md:px-10 md:py-40">
        <div className="mx-auto max-w-[1000px]">
          <h2 id="close-title" className="mx-auto max-w-[18ch] text-[clamp(2.2rem,5.6vw,4.8rem)] font-medium leading-[0.95] tracking-tightest text-[#F2F7F6]">
            For 2,400 years, clubbing was judged by eye. Now it can be measured.
          </h2>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={openScan}
              className="inline-flex items-center gap-3 rounded-full bg-[#F2F7F6] px-7 py-4 text-[15px] font-medium text-ink transition-transform hover:scale-[1.02] active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5EF2DE]"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" fill="currentColor"><path d="M3 1.5v11l9-5.5z" /></svg>
              Watch a real scan
            </button>
          </div>
          <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.14em] text-[#D9E6E4]/50">In private testing on iPhone</p>
        </div>
      </section>

      <footer className="bg-[#061015] px-5 pb-10 md:px-10">
        <div className="mx-auto max-w-[1200px] border-t border-[#5EF2DE]/15 pt-6 font-mono text-[10.5px] uppercase leading-relaxed tracking-[0.1em] text-[#D9E6E4]/50">
          <p>Nail Vitals · A screening aid, not a diagnostic device · Measured on your iPhone with Apple Vision</p>
          <p className="mt-2 normal-case tracking-[0.02em]">
            Sources: Myers &amp; Farquhar, JAMA 2001; Bentley et al., Lancet 1976; Husarik et al., Swiss Med Wkly 2002; Regan et al., Lancet 1967
          </p>
        </div>
      </footer>
    </>
  );
}
