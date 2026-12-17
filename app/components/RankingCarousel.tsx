"use client";

import { useEffect, useRef, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import type { FeaturedCourse } from "../types";

export default function RankingCarousel({ courses, onReserve }: { courses: FeaturedCourse[]; onReserve: () => void }) {
  const [viewport, carousel] = useEmblaCarousel({ align: "start", containScroll: "trimSnaps" });
  const bar = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState<Record<string, boolean>>({});
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);
  const count = courses.length;

  useEffect(() => {
    if (!carousel) return;
    const progress = () => {
      const fraction = Math.max(0, Math.min(1, carousel.scrollProgress()));
      if (bar.current) bar.current.style.transform = `scaleX(${(1 + fraction * (count - 1)) / count})`;
    };
    const update = () => {
      setCanPrev(carousel.canScrollPrev());
      setCanNext(carousel.canScrollNext());
      progress();
    };
    update();
    carousel.on("scroll", progress).on("select", update).on("reInit", update);
    const root = carousel.rootNode();
    let distance = 0;
    let lastWheel = 0;
    let moved = false;
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      if (event.timeStamp - lastWheel > 160 || event.deltaX * distance < 0) {
        distance = 0;
        moved = false;
      }
      lastWheel = event.timeStamp;
      event.preventDefault();
      if (moved) return;
      distance += event.deltaX;
      if (Math.abs(distance) < 24) return;
      moved = true;
      if (distance > 0) carousel.scrollNext();
      else carousel.scrollPrev();
    };
    if (count > 1) root.addEventListener("wheel", wheel, { passive: false });
    return () => {
      root.removeEventListener("wheel", wheel);
      carousel.off("scroll", progress).off("select", update).off("reInit", update);
    };
  }, [carousel, count]);

  if (!count) return null;

  return (
    <>
      <div ref={viewport} className="overflow-hidden" role="group" aria-label="おすすめコース">
        <ul className="flex gap-5 md:gap-8 [touch-action:pan-y_pinch-zoom] cursor-grab active:cursor-grabbing">
          {courses.map((course, index) => (
            <li key={course.id} className={`flex flex-col min-w-0 shrink-0 w-[86%] ${count === 2 ? "md:w-[60%]" : "md:w-[45%] lg:w-[38%]"} only:w-full md:only:w-[45%] lg:only:w-[38%]`}>
              <div className="relative w-full aspect-[4/5] bg-secondary grid place-items-center overflow-hidden">
                {course.image && !failed[course.id] ? (
                  <img src={course.image} alt={course.title} loading="lazy"
                    className="absolute inset-0 w-full h-full object-cover" draggable={false}
                    onError={() => setFailed(prev => ({ ...prev, [course.id]: true }))} />
                ) : (
                  <span aria-hidden="true" className="font-serif tracking-[0.3em] text-primary/60">HAIRHOLIC</span>
                )}
              </div>
              <div aria-hidden="true" className="flex items-center gap-4 text-primary font-serif tracking-widest mt-6 mb-3">
                {String(index + 1).padStart(2, "0")}
                <span className="w-12 h-px bg-primary/50" />
              </div>
              <h4 className="font-sans text-lg font-normal tracking-wide leading-relaxed">{course.title}</h4>
              <p className="mt-3 mb-5 text-sm leading-7 text-muted-foreground grow">{course.description}</p>
              <p className="flex items-baseline gap-2">
                <span className="font-sans text-lg font-medium lining-nums tabular-nums tracking-normal text-primary">{course.price.replace(/[\\/]/g, "¥")}</span>
                <span className="text-xs text-muted-foreground">税込</span>
              </p>
              <a href="#reservation" onClick={event => { event.preventDefault(); onReserve(); }}
                className="mt-2 inline-flex items-center gap-4 min-h-11 self-start border-b border-primary/50 text-sm tracking-wider hover:text-primary focus-visible:outline-offset-[-2px]">
                予約方法を見る <span aria-hidden="true" className="text-primary">↓</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      {count > 1 && (
        <div className="mt-6 flex items-center gap-3">
          <div aria-hidden="true" className="mr-3 h-px flex-1 bg-primary/20">
            <div ref={bar} className="h-full origin-left bg-primary" />
          </div>
          <button type="button" aria-label="前のおすすめ" disabled={!canPrev}
            onClick={() => carousel?.scrollPrev()}
            className="size-11 cursor-pointer rounded-full border border-primary/40 text-xl text-primary hover:border-primary disabled:cursor-default disabled:opacity-30">←</button>
          <button type="button" aria-label="次のおすすめ" disabled={!canNext}
            onClick={() => carousel?.scrollNext()}
            className="size-11 cursor-pointer rounded-full border border-primary/40 text-xl text-primary hover:border-primary disabled:cursor-default disabled:opacity-30">→</button>
        </div>
      )}
    </>
  );
}
