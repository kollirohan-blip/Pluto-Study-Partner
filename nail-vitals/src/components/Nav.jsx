import { openScan } from './ScanVideo.jsx';

/**
 * Site-wide nav. White + mix-blend-difference so it reads on paper and on the
 * dark sections alike.
 */
export default function Nav() {
  return (
    <header id="site-nav" className="pointer-events-none fixed inset-x-0 top-0 z-50 text-white mix-blend-difference">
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
        <nav aria-label="Primary" className="hidden items-center gap-7 font-mono text-[11px] uppercase tracking-[0.14em] text-white/60 md:flex">
          <a href="#method" className="transition-colors hover:text-white">How it works</a>
          <a href="#trust" className="transition-colors hover:text-white">Trust</a>
          <a href="#privacy" className="transition-colors hover:text-white">Privacy</a>
          <a href="#next" className="transition-colors hover:text-white">What’s next</a>
        </nav>
        <button
          type="button"
          onClick={openScan}
          className="rounded-full border border-white/80 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors hover:bg-white hover:text-black"
        >
          Watch a real scan
        </button>
      </div>
    </header>
  );
}
