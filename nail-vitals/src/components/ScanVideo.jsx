import { useEffect, useRef, useState } from 'react';
import reportShot from '../assets/screens/06-report-card.webp';
import checksShot from '../assets/screens/09-check-numbers.webp';

/**
 * "Watch a real scan". Set SCAN_VIDEO to the 30–45 s phone screen recording
 * (e.g. put it at public/scan.mp4 and use '/scan.mp4'). Until it exists, the
 * dialog says so plainly and shows real screens instead of pretending.
 */
export const SCAN_VIDEO = null;

export const openScan = () => window.dispatchEvent(new CustomEvent('nv:open-scan'));

export default function ScanVideo() {
  const [open, setOpen] = useState(false);
  const dialog = useRef(null);
  const closeBtn = useRef(null);
  const opener = useRef(null);

  useEffect(() => {
    const onOpen = () => {
      opener.current = document.activeElement;
      setOpen(true);
    };
    window.addEventListener('nv:open-scan', onOpen);
    return () => window.removeEventListener('nv:open-scan', onOpen);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    closeBtn.current?.focus();
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    document.documentElement.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.documentElement.style.overflow = '';
      opener.current?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && setOpen(false)}
      data-lenis-prevent
    >
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="scan-title"
        className="max-h-[92svh] w-full max-w-[760px] overflow-y-auto rounded-[22px] border border-white/10 bg-[#0B0F11] p-6 text-[#F2F7F6] shadow-2xl md:p-8"
      >
        <div className="flex items-start justify-between gap-6">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#56B6C6]">Watch a real scan</p>
            <h2 id="scan-title" className="mt-2 text-[26px] font-medium leading-tight tracking-[-0.02em]">
              {SCAN_VIDEO ? 'One full scan, recorded on iPhone' : 'The scan recording is being filmed'}
            </h2>
          </div>
          <button
            ref={closeBtn}
            type="button"
            onClick={() => setOpen(false)}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/25 hover:bg-white hover:text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {SCAN_VIDEO ? (
          <video className="mt-6 w-full rounded-[14px] bg-black" src={SCAN_VIDEO} controls playsInline autoPlay muted />
        ) : (
          <>
            <p className="mt-3 max-w-[56ch] text-[15px] leading-relaxed text-white/70">
              The camera screens can only be recorded on a phone, so a 30–45 second screen recording of
              one full scan is next on our list. Until it&apos;s ready, these are real screens from the
              app, shown with sample history.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-4">
              {[
                [reportShot, 'Result screen: Nothing stood out today, 166.8° ± 3°, Typical, 6 of 6 checks passed'],
                [checksShot, 'Measurement checks: all 6 passed, each with its number and pass rule'],
              ].map(([src, alt]) => (
                <img key={src} src={src} alt={alt} className="w-full rounded-[18px] border border-white/10" />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
