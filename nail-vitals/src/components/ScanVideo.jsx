import { useEffect, useRef, useState } from 'react';
import videoSrc from '../assets/video/nail-vitals-45s.mp4';

/**
 * "Watch the 45-second video": the team's RSQ video (44 s, 720p, captions
 * burned in). In the single-file build Vite inlines it as a data URI; it is
 * turned into a blob URL before playing, since some browsers (Safari) won't
 * seek inside a long data: video.
 */
// The same video, as submitted to HOSA (unlisted on YouTube)
export const YOUTUBE_URL = 'https://youtu.be/oGMdpsyL3q8';

export const openScan = () => window.dispatchEvent(new CustomEvent('nv:open-scan'));

let blobUrl = null;
function playableSrc() {
  if (!videoSrc.startsWith('data:')) return Promise.resolve(videoSrc);
  if (blobUrl) return Promise.resolve(blobUrl);
  return fetch(videoSrc)
    .then((r) => r.blob())
    .then((b) => (blobUrl = URL.createObjectURL(b)))
    .catch(() => videoSrc);
}

export default function ScanVideo() {
  const [open, setOpen] = useState(false);
  const [src, setSrc] = useState(null);
  const closeBtn = useRef(null);
  const opener = useRef(null);
  const video = useRef(null);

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
    let alive = true;
    playableSrc().then((s) => alive && setSrc(s));
    closeBtn.current?.focus();
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    document.documentElement.style.overflow = 'hidden';
    return () => {
      alive = false;
      window.removeEventListener('keydown', onKey);
      document.documentElement.style.overflow = '';
      opener.current?.focus?.();
    };
  }, [open]);

  // Start playing once the source is ready (the click that opened the dialog
  // counts as the user's go-ahead for sound; if the browser still refuses,
  // the controls are there)
  useEffect(() => {
    if (open && src) video.current?.play().catch(() => {});
  }, [open, src]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && setOpen(false)}
      data-lenis-prevent
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="scan-title"
        className="max-h-[92svh] w-full max-w-[960px] overflow-y-auto rounded-[22px] border border-white/10 bg-[#0B0F11] p-5 text-[#F2F7F6] shadow-2xl md:p-7"
      >
        <div className="flex items-start justify-between gap-6">
          <div>
            <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-[#56B6C6]">The 45-second video</p>
            <h2 id="scan-title" className="mt-2 text-[22px] font-medium leading-tight tracking-[-0.02em] md:text-[26px]">
              Nail Vitals: clubbing, measured
            </h2>
          </div>
          <button
            ref={closeBtn}
            type="button"
            onClick={() => setOpen(false)}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/25 hover:bg-white hover:text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            aria-label="Close video"
          >
            ✕
          </button>
        </div>

        <div className="mt-5 aspect-video w-full overflow-hidden rounded-[14px] bg-black">
          {src && (
            <video
              ref={video}
              className="h-full w-full"
              src={src}
              controls
              playsInline
              preload="auto"
              aria-label="Nail Vitals RSQ video, 44 seconds, with captions"
            />
          )}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <p className="text-[14px] leading-relaxed text-white/60">Captions are built into the video. A screening aid, not a diagnosis.</p>
          <a
            href={YOUTUBE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/25 px-5 text-[14px] text-white/85 transition-colors hover:bg-white hover:text-black"
          >
            Watch on YouTube <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
    </div>
  );
}
