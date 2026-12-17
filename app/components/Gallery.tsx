"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Flip } from "gsap/dist/Flip";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { GalleryImage } from "../hooks/useMicroCMS";

type Props = { images: GalleryImage[]; title: string; onFailure: (url: string) => void };
type Open = (index: number, target: HTMLElement) => void;
type PhotoProps = Pick<Props, "images" | "onFailure"> & { open: Open };

function source(image: GalleryImage, width: number) {
  const url = new URL(image.url);
  if (url.hostname === "images.microcms-assets.io") {
    url.searchParams.set("w", String(width));
    url.searchParams.set("auto", "compress");
  }
  return url.href;
}

function Photo({ images, onFailure, open, index, large, duplicate }: PhotoProps & {
  index: number; large?: boolean; duplicate?: boolean;
}) {
  const image = images[index];
  return (
    <button type="button" tabIndex={duplicate ? -1 : 0}
      className="group block size-full overflow-hidden bg-background cursor-zoom-in focus-visible:outline-offset-[-3px]"
      onClick={event => open(index, event.currentTarget)}>
      <img src={source(image, large ? 1080 : 640)} alt={image.alt || `ギャラリー写真 ${index + 1}`}
        loading="lazy" draggable={false} onError={() => onFailure(image.url)}
        className="block size-full object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-105" />
    </button>
  );
}

function Strip({ indices, reverse, paused, ...props }: PhotoProps & {
  indices: number[]; reverse: boolean; paused: boolean;
}) {
  const track = useRef<HTMLDivElement>(null);
  const stop = useRef(paused);
  useLayoutEffect(() => { stop.current = paused; }, [paused]);

  useLayoutEffect(() => {
    const row = track.current!;
    const viewport = row.parentElement!;
    let width = 0, offset = 0, speed = 0;
    let pointer = -1, start = 0, last = 0, time = 0;
    let dragged = false, hover = false;
    const draw = () => {
      if (!width) return;
      offset = ((offset % width) + width) % width;
      row.style.transform = `translate3d(${offset - width}px,0,0)`;
    };
    const measure = () => {
      const next = row.children[1].getBoundingClientRect().left - row.children[0].getBoundingClientRect().left;
      offset = width ? offset * next / width : 0;
      width = next;
      draw();
    };
    const tick = (_: number, delta: number) => {
      if (pointer !== -1 || stop.current || (viewport.contains(document.activeElement) && document.activeElement?.matches(":focus-visible"))) return;
      const dt = Math.min(delta, 50) / 1000;
      const target = hover ? 0 : reverse ? 29 : -29;
      speed += (target - speed) * (1 - Math.exp(-5 * dt));
      offset += speed * dt;
      draw();
    };
    const down = (e: PointerEvent) => {
      if (!e.isPrimary || e.button !== 0) return;
      pointer = e.pointerId;
      dragged = false;
      start = last = e.clientX;
      time = e.timeStamp;
      speed = 0;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return;
      if (!dragged && Math.abs(e.clientX - start) < 6) return;
      dragged = true;
      viewport.setPointerCapture(pointer);
      offset += e.clientX - last;
      speed = gsap.utils.clamp(-1400, 1400, (e.clientX - last) * 1000 / Math.max(8, e.timeStamp - time));
      time = e.timeStamp;
      last = e.clientX;
      draw();
    };
    const up = (e: PointerEvent) => {
      if (pointer !== e.pointerId) return;
      if (e.timeStamp - time > 90 || e.type === "pointercancel") speed = 0;
      pointer = -1;
    };
    const click = (e: MouseEvent) => {
      if (dragged && e.detail) e.stopPropagation();
    };
    const enter = (e: PointerEvent) => { hover = e.pointerType === "mouse"; };
    const leave = () => { hover = false; };
    const focus = (event: FocusEvent) => {
      const button = event.target as HTMLElement;
      if (!button.matches(":focus-visible")) return;
      const bounds = viewport.getBoundingClientRect();
      const rect = button.getBoundingClientRect();
      if (rect.left < bounds.left || rect.right > bounds.right) {
        offset += bounds.left + 4 - rect.left;
        speed = 0;
        draw();
      }
    };
    const resize = new ResizeObserver(measure);
    const visible = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) gsap.ticker.add(tick);
      else gsap.ticker.remove(tick);
    });
    measure();
    resize.observe(viewport);
    visible.observe(viewport);
    viewport.addEventListener("pointerdown", down);
    viewport.addEventListener("pointerenter", enter);
    viewport.addEventListener("pointerleave", leave);
    viewport.addEventListener("click", click, true);
    viewport.addEventListener("focusin", focus);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      resize.disconnect();
      visible.disconnect();
      gsap.ticker.remove(tick);
      viewport.removeEventListener("pointerdown", down);
      viewport.removeEventListener("pointerenter", enter);
      viewport.removeEventListener("pointerleave", leave);
      viewport.removeEventListener("click", click, true);
      viewport.removeEventListener("focusin", focus);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [indices.length, reverse]);

  return (
    <div className="overflow-clip select-none [touch-action:pan-y_pinch-zoom]">
      <div ref={track} className="flex">
        {[0, 1].map(copy => (
          <div key={copy} className="flex w-full shrink-0" style={{ width: `calc(var(--tile) * ${indices.length})` }}
            aria-hidden={copy === 0}>
            {indices.map(index => (
              <div key={index} className="aspect-[4/5] min-w-0 flex-1 px-1">
                <Photo {...props} index={index} duplicate={copy === 0} />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function Grid(props: PhotoProps) {
  const grid = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tween = gsap.from(grid.current!.querySelectorAll("button"), {
      opacity: 0, y: 14, duration: 0.55, stagger: { amount: 0.42 }, ease: "power3.out",
    });
    return () => { tween.revert(); };
  }, [props.images]);

  // 5枚のまとまりを作り、最後が1枚だけになる場合は4枚と2枚に分ける。
  const groups = [];
  for (let i = 0; i < props.images.length;) {
    const remaining = props.images.length - i;
    const size = remaining === 6 ? 4 : Math.min(5, remaining);
    const columns = ["", "max-w-xl mx-auto", "grid-cols-2", "grid-cols-2 md:grid-cols-3", "grid-cols-2 md:grid-cols-4", "grid-cols-2 md:grid-cols-4"][size];
    const start = i;
    groups.push(
      <div key={start} className={`grid gap-2 ${columns}`}>
        {Array.from({ length: size }, (_, j) => {
          const hero = j === 0 && (size === 5 || size === 3);
          const layout = hero
            ? size === 5 ? "col-span-2 aspect-[2/1] md:aspect-auto md:row-span-2" : "col-span-2 aspect-[2/1] md:col-span-1 md:aspect-square"
            : "aspect-square";
          return (
            <div key={j} className={`relative w-full min-w-0 overflow-hidden ${layout}`}>
              <div className="absolute inset-0">
                <Photo {...props} index={start + j} large={hero || size <= 2} />
              </div>
            </div>
          );
        })}
      </div>
    );
    i += size;
  }
  return <div ref={grid} className="space-y-2">{groups}</div>;
}

function Viewer({ images, initial, origin, close }: Pick<Props, "images"> & {
  initial: number; origin: HTMLElement; close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const photo = useRef<HTMLImageElement>(null);
  const [index, setIndex] = useState(initial);
  const swipe = useRef(0);
  const step = (delta: number) => setIndex(i => (i + delta + images.length) % images.length);
  const canAnimate = () => origin.isConnected && !matchMedia("(prefers-reduced-motion: reduce)").matches;

  useLayoutEffect(() => {
    const modal = dialog.current!;
    const previous = document.documentElement.style.overflow;
    modal.showModal();
    document.documentElement.style.overflow = "hidden";
    gsap.registerPlugin(Flip);
    const ctx = gsap.context(() => {
      if (canAnimate()) Flip.fit(photo.current!, origin, {
        scale: true, duration: 0.48, ease: "power3.out", runBackwards: true,
      });
    });
    return () => {
      ctx.revert();
      document.documentElement.style.overflow = previous;
      modal.close();
    };
  }, [origin]);

  const dismiss = () => {
    if (index !== initial || !canAnimate()) return close();
    gsap.killTweensOf(photo.current);
    Flip.fit(photo.current!, origin, { scale: true, duration: 0.32, ease: "power2.inOut", onComplete: close });
  };
  const image = images[index];
  return (
    <dialog ref={dialog} aria-label="ギャラリー拡大表示" onCancel={e => { e.preventDefault(); dismiss(); }}
      onKeyDown={e => {
        if (e.key === "ArrowRight") step(1);
        if (e.key === "ArrowLeft") step(-1);
      }}
      onClick={e => { if (e.target === e.currentTarget) dismiss(); }}
      className="fixed inset-0 m-auto h-dvh w-screen max-h-none max-w-none bg-transparent text-white backdrop:bg-black/95 open:flex open:flex-col open:items-center open:justify-center">
      <button type="button" aria-label="閉じる" className="absolute z-10 right-4 top-4 size-12 cursor-pointer text-3xl" onClick={dismiss}>×</button>
      <img ref={photo} key={index} alt={image.alt || `ギャラリー写真 ${index + 1}`}
        src={source(image, 1920)} onError={e => {
          const fallback = source(image, 640);
          if (e.currentTarget.src !== fallback) e.currentTarget.src = fallback;
        }}
        className="w-[94vw] h-[74dvh] object-contain select-none [touch-action:pan-y_pinch-zoom]"
        draggable={false}
        onPointerDown={e => { swipe.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerUp={e => {
          if (Math.abs(e.clientX - swipe.current) > 45) step(e.clientX < swipe.current ? 1 : -1);
        }} />
      {images.length > 1 && (
        <div className="mt-4 flex items-center gap-6">
          <button type="button" className="size-12 text-2xl cursor-pointer" aria-label="前の写真" onClick={() => step(-1)}>←</button>
          <span aria-live="polite" className="text-sm tracking-widest tabular-nums">{index + 1} / {images.length}</span>
          <button type="button" className="size-12 text-2xl cursor-pointer" aria-label="次の写真" onClick={() => step(1)}>→</button>
        </div>
      )}
    </dialog>
  );
}

export default function Gallery({ images, title, onFailure }: Props) {
  const [all, setAll] = useState(false);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [viewer, setViewer] = useState<{ initial: number; origin: HTMLElement; images: GalleryImage[] } | null>(null);
  const count = images.length;
  const moving = count >= 5 && !all && !reduced;
  const rows = count >= 10 ? 2 : 1;
  const props: PhotoProps = { images, onFailure, open: (initial, origin) => setViewer({ initial, origin, images }) };

  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [moving, count]);

  return (
    <section id="gallery" className="py-28 md:py-36 bg-secondary">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="mb-3 text-xs tracking-[0.4em] uppercase text-primary">Gallery</p>
            <div className="w-12 h-px bg-primary mb-6" />
            <h2 className="font-serif text-2xl md:text-3xl lg:text-4xl font-light tracking-wider">{title || "ギャラリー"}</h2>
          </div>
          {count >= 5 && !reduced && (
            <div className="flex items-center gap-6 text-xs tracking-widest text-primary">
              {moving && <button type="button" className="cursor-pointer min-h-11" onClick={() => setPaused(v => !v)}>{paused ? "再生" : "一時停止"}</button>}
              <button type="button" className="cursor-pointer min-h-11 border-b border-primary/60" aria-expanded={all}
                onClick={() => setAll(v => !v)}>{all ? "一覧を閉じる" : `VIEW ALL  (${count})`}</button>
            </div>
          )}
        </div>
        {moving ? (
          <div className="-mx-1 space-y-2 [--tile:56%] sm:[--tile:36%] lg:[--tile:26%]">
            {Array.from({ length: rows }, (_, row) => (
              <Strip key={row} {...props} reverse={row === 1} paused={paused || !!viewer}
                indices={images.map((_, i) => i).filter(i => i % rows === row)} />
            ))}
          </div>
        ) : <Grid {...props} />}
        <div className="mt-12 text-center">
          <a href="https://www.instagram.com/hairholic_nagasaki" target="_blank" rel="noopener noreferrer"
            className="inline-flex border border-border text-muted-foreground text-xs tracking-widest hover:border-primary hover:text-primary px-8 py-3">
            Instagram で最新情報をチェック
          </a>
        </div>
      </div>
      {viewer && <Viewer {...viewer} close={() => setViewer(null)} />}
    </section>
  );
}
