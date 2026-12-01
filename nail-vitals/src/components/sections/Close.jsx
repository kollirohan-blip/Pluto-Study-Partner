export default function Close({ children }) {
  return (
    <>
      <section id="team" aria-labelledby="team-title" className="bg-black px-5 pb-10 pt-4 text-[#F2F7F6] md:px-10">
        <div className="mx-auto flex max-w-[1200px] flex-col justify-between gap-4 border-t border-white/10 pt-10 md:flex-row md:items-baseline">
          <h2 id="team-title" className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#56B6C6]">Team</h2>
          <p className="max-w-[60ch] text-[16px] leading-relaxed text-white/80">
            Built by <span className="font-medium text-white">Rohan Kolli</span> and{' '}
            <span className="font-medium text-white">Rohan Das</span> for HOSA Medical Innovation 2026–27.
            Passed the in-house round on Oct 20, 2026.
          </p>
        </div>
      </section>

      {children}

      <footer className="bg-black px-5 pb-10 md:px-10">
        <div className="mx-auto max-w-[1200px] border-t border-white/10 pt-6 font-mono text-[10.5px] uppercase leading-relaxed tracking-[0.1em] text-[#D9E6E4]/50">
          <p>Nail Vitals · A screening aid, not a diagnostic device · Measured on your iPhone with Apple Vision</p>
          <p className="mt-2 normal-case tracking-[0.02em]">
            Sources: Myers &amp; Farquhar, JAMA 2001; Bentley et al., Lancet 1976; Husarik et al., Swiss Med Wkly 2002; Regan et al., Lancet 1967
          </p>
        </div>
      </footer>
    </>
  );
}
