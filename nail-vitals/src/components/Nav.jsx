/**
 * Site-wide nav. White + mix-blend-difference so it reads on paper and on the
 * dark sections alike. Faded in by the intro timeline (starts visible if motion
 * is reduced).
 */
export default function Nav({ reduced }) {
  return (
    <header
      id="site-nav"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 text-white mix-blend-difference"
      style={{ opacity: reduced ? 1 : 0 }}
    >
      <div
        className="pointer-events-auto mx-auto flex w-full max-w-[1440px] items-center justify-between pb-3 pt-5 md:pt-6"
        style={{
          paddingLeft: 'max(20px, env(safe-area-inset-left, 0px))',
          paddingRight: 'max(20px, env(safe-area-inset-right, 0px))',
        }}
      >
        <a href="#top" className="flex items-center gap-2.5" aria-label="Nail Vitals home">
          <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
            <path d="M2 15.5 H11 L19.5 6.5" stroke="currentColor" strokeWidth="1.6" />
            <path d="M7 15.5 A4 4 0 0 1 9.6 12.1" stroke="currentColor" strokeWidth="1.2" />
            <circle cx="11" cy="15.5" r="1.6" fill="currentColor" />
          </svg>
          <span className="text-[15px] font-semibold tracking-[-0.01em]">Nail Vitals</span>
        </a>
        <nav aria-label="Primary" className="hidden items-center gap-8 font-mono text-[11px] uppercase tracking-[0.14em] text-white/60 md:flex">
          <a href="#method" className="transition-colors hover:text-white">How it works</a>
          <a href="#app" className="transition-colors hover:text-white">The app</a>
          <a href="#under-the-hood" className="transition-colors hover:text-white">Under the hood</a>
        </nav>
        <a
          href="#get"
          className="rounded-full border border-white/80 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors hover:bg-white hover:text-black"
        >
          Get the app
        </a>
      </div>
    </header>
  );
}
