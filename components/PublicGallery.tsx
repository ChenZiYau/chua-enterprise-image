"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ImageEntry, Property } from "@/lib/types";

/**
 * Customer-facing gallery, opened mostly from WhatsApp on a phone.
 *
 * The photos are a walkthrough of the home in the order the landlord set in
 * the dashboard, so they are shown uncropped, one after another, numbered.
 * On wide screens a pinned index of the rooms tracks where you are and jumps
 * to any photo; on phones a slim bar shows your position once the title has
 * scrolled away. Any photo opens full screen.
 */
export default function PublicGallery({
  property,
  images,
}: {
  property: Property | null;
  images: ImageEntry[];
}) {
  const title = property?.name ?? "Property photos";
  const [current, setCurrent] = useState(0);
  const [pastHeader, setPastHeader] = useState(false);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const figures = useRef<(HTMLElement | null)[]>([]);
  const header = useRef<HTMLElement>(null);

  // "You are here": the last photo whose top has passed 40% down the screen.
  // Measured on every scroll frame, so jumps (index, closing full screen) and
  // photos that change height as they load are always reflected.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.4;
      let index = 0;
      figures.current.forEach((el, i) => {
        if (el && el.getBoundingClientRect().top <= line) index = i;
      });
      setCurrent(index);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [images.length]);

  // The phone position bar appears once the property name is off screen.
  useEffect(() => {
    const el = header.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setPastHeader(!entry.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, [images.length]);

  const jumpTo = useCallback((index: number, smooth = true) => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    figures.current[index]?.scrollIntoView({ behavior: smooth && !reduce ? "smooth" : "auto", block: "start" });
  }, []);

  const closeLightbox = useCallback(
    (at: number) => {
      setLightbox(null);
      // Land back on the photo they ended on, not the one they opened.
      if (at !== current) jumpTo(at, false);
    },
    [current, jumpTo],
  );

  if (images.length === 0) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center px-6 py-16">
        <Wordmark />
        <h1 className="name-in mt-6 text-balance text-[clamp(2.5rem,9vw,4rem)] font-bold leading-[0.95] tracking-[-0.03em]">
          {title}
        </h1>
        <p className="mt-5 max-w-md text-[0.9375rem] leading-relaxed text-slate">
          There are no photos here yet. Open this link again later, or ask us to send photos of this home.
        </p>
      </main>
    );
  }

  const count = `${images.length} ${images.length === 1 ? "photo" : "photos"}`;

  return (
    <>
      {/* Phones: where am I in the walkthrough */}
      <div
        aria-hidden={!pastHeader}
        className={
          "fixed inset-x-0 top-0 z-30 border-b border-hairline bg-plaster/90 backdrop-blur-md transition-transform duration-200 lg:hidden " +
          (pastHeader ? "translate-y-0" : "-translate-y-full")
        }
      >
        <div className="mx-auto flex max-w-2xl items-baseline justify-between gap-4 px-5 py-3 text-sm">
          <span className="truncate font-semibold">{photoLabel(images[current], current)}</span>
          <span className="shrink-0 tabular-nums text-slate">
            {current + 1} of {images.length}
          </span>
        </div>
      </div>

      <div className="mx-auto max-w-[1240px] px-5 sm:px-8 lg:grid lg:grid-cols-[minmax(240px,300px)_minmax(0,1fr)] lg:gap-16">
        {/* Title + room index (pinned beside the photos on wide screens) */}
        <aside className="lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:py-12">
          <header ref={header} className="pb-10 pt-10 lg:pb-8 lg:pt-0">
            <Wordmark />
            <h1 className="name-in mt-6 text-balance text-[clamp(2.75rem,11vw,4.5rem)] font-bold leading-[0.92] tracking-[-0.035em] lg:text-[clamp(2.5rem,4vw,3.75rem)]">
              {title}
            </h1>
            <p className="mt-4 text-[0.9375rem] leading-relaxed text-slate">
              {property?.city ? <>{property.city}<br /></> : null}
              {count}. <span className="lg:hidden">Tap</span><span className="hidden lg:inline">Click</span> any photo to see it full screen.
            </p>
          </header>

          <nav aria-label="Photos in this gallery" className="hidden min-h-0 flex-1 border-t border-hairline pt-5 lg:block">
            <ol className="-mx-2 h-full overflow-y-auto pb-4 pr-1 [scrollbar-width:thin]">
              {images.map((img, index) => {
                const active = index === current;
                return (
                  <li key={img.id}>
                    <button
                      type="button"
                      onClick={() => jumpTo(index)}
                      aria-current={active ? "true" : undefined}
                      className={
                        "grid w-full grid-cols-[2rem_minmax(0,1fr)] items-baseline rounded-md px-2 py-1.5 text-left text-sm transition-colors " +
                        (active ? "text-ink" : "text-slate hover:text-ink")
                      }
                    >
                      <span className={"tabular-nums " + (active ? "text-spruce" : "text-slate/70")}>{index + 1}</span>
                      <span className={"truncate " + (active ? "font-semibold" : "")}>{photoLabel(img, index)}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
        </aside>

        {/* The walkthrough */}
        <main className="pb-20 lg:py-12">
          <ol className="flex flex-col gap-14 sm:gap-20">
            {images.map((img, index) => (
              <li
                key={img.id}
                ref={(el) => {
                  figures.current[index] = el;
                }}
                data-index={index}
                id={`photo-${index + 1}`}
                className="scroll-mt-16 lg:scroll-mt-12"
              >
                <figure>
                  <button
                    type="button"
                    onClick={() => setLightbox(index)}
                    aria-label={`View ${photoLabel(img, index)} full screen`}
                    className="block w-full overflow-hidden rounded-md bg-matte"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img.imageUrl}
                      alt={photoLabel(img, index)}
                      loading={index < 2 ? "eager" : "lazy"}
                      decoding="async"
                      draggable={false}
                      className="mx-auto block h-auto max-h-[82dvh] w-auto max-w-full"
                    />
                  </button>
                  <figcaption className="mt-4 grid grid-cols-[2.25rem_minmax(0,1fr)] items-baseline gap-x-2 sm:grid-cols-[2.75rem_minmax(0,1fr)]">
                    <span className="text-sm tabular-nums text-slate" aria-hidden>
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[1.0625rem] font-semibold leading-snug">{photoLabel(img, index)}</p>
                      {img.description?.trim() && (
                        <p className="mt-1.5 max-w-[62ch] whitespace-pre-wrap break-words text-[0.9375rem] leading-relaxed text-slate">
                          {img.description.trim()}
                        </p>
                      )}
                    </div>
                  </figcaption>
                </figure>
              </li>
            ))}
          </ol>

          <footer className="mt-20 border-t border-hairline pt-6 text-sm text-slate">
            Photos shared by Chua Enterprise.
          </footer>
        </main>
      </div>

      {lightbox !== null && images[lightbox] && (
        <Lightbox images={images} start={lightbox} onClose={closeLightbox} />
      )}
    </>
  );
}

/** A photo's name, or its place in the walkthrough when it has no title. */
function photoLabel(img: ImageEntry | undefined, index: number) {
  return img?.title?.trim() || `Photo ${index + 1}`;
}

function Wordmark() {
  return <p className="text-sm font-semibold tracking-[-0.01em] text-slate">Chua Enterprise</p>;
}

/** Full-screen viewer: swipe, arrow keys, Escape; focus stays inside. */
function Lightbox({
  images,
  start,
  onClose,
}: {
  images: ImageEntry[];
  start: number;
  onClose: (at: number) => void;
}) {
  const [at, setAt] = useState(start);
  const dialog = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const many = images.length > 1;

  const step = useCallback(
    (dir: 1 | -1) => setAt((cur) => (cur + dir + images.length) % images.length),
    [images.length],
  );

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose(at);
      if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
      if (e.key === "Tab") {
        const buttons = Array.from(dialog.current?.querySelectorAll<HTMLButtonElement>("button") ?? []);
        const first = buttons[0], last = buttons[buttons.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [at, onClose, step]);

  // Warm the neighbours so swiping feels instant.
  useEffect(() => {
    if (!many) return;
    for (const i of [at + 1, at - 1]) {
      const next = images[(i + images.length) % images.length];
      if (next) new Image().src = next.imageUrl;
    }
  }, [at, images, many]);

  const img = images[at];
  const name = photoLabel(img, at);

  return (
    <div
      ref={dialog}
      role="dialog"
      aria-modal="true"
      aria-label={`${name}, photo ${at + 1} of ${images.length}`}
      className="fixed inset-0 z-50 flex h-dvh flex-col bg-black text-white"
    >
      <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <span className="text-sm tabular-nums text-white/70" aria-live="polite">
          {at + 1} of {images.length}
        </span>
        <button
          ref={closeButton}
          type="button"
          onClick={() => onClose(at)}
          className="rounded-full px-4 py-2 text-sm font-semibold text-white ring-1 ring-white/25 transition-colors hover:bg-white/10"
        >
          Close
        </button>
      </div>

      <div
        className="relative flex min-h-0 flex-1 items-center justify-center px-2 sm:px-16"
        style={{ touchAction: "pan-y pinch-zoom" }}
        onTouchStart={(e) => {
          const t = e.touches[0];
          touchStart.current = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
        }}
        onTouchMove={(e) => { if (e.touches.length !== 1) touchStart.current = null; }}
        onTouchCancel={() => { touchStart.current = null; }}
        onTouchEnd={(e) => {
          const s = touchStart.current;
          touchStart.current = null;
          if (!s || !many || e.touches.length || !e.changedTouches.length) return;
          const t = e.changedTouches[0];
          const dx = t.clientX - s.x, dy = t.clientY - s.y;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={img.id}
          src={img.imageUrl}
          alt={name}
          draggable={false}
          className="max-h-full max-w-full select-none object-contain"
        />
        {many && (
          <>
            <StepButton dir={-1} onClick={() => step(-1)} />
            <StepButton dir={1} onClick={() => step(1)} />
          </>
        )}
      </div>

      <div className="mx-auto w-full max-w-3xl px-5 pb-6 pt-4 sm:px-6">
        <p className="text-base font-semibold">{name}</p>
        {img.description?.trim() && (
          <p className="mt-1 max-h-28 overflow-y-auto whitespace-pre-wrap break-words text-sm leading-relaxed text-white/70">
            {img.description.trim()}
          </p>
        )}
      </div>
    </div>
  );
}

function StepButton({ dir, onClick }: { dir: 1 | -1; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={dir === 1 ? "Next photo" : "Previous photo"}
      className={
        "absolute top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-black/40 text-white ring-1 ring-white/20 transition-colors hover:bg-white/15 " +
        (dir === 1 ? "right-2 sm:right-4" : "left-2 sm:left-4")
      }
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={dir === 1 ? "m9 6 6 6-6 6" : "m15 6-6 6 6 6"} />
      </svg>
    </button>
  );
}
