"use client";

import { useLayoutEffect, useRef } from "react";

export const PAGE_SIZE = 6;

export function pageNumbers(page: number, total: number) {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  if (page <= 3) return [1, 2, 3, 4, 0, total];
  if (page >= total - 2) return [1, 0, total - 3, total - 2, total - 1, total];
  return [1, 0, page - 1, page, page + 1, 0, total];
}

export default function NewsPager({ page, count, change }: {
  page: number; count: number; change: (next: number) => void;
}) {
  const total = Math.ceil(count / PAGE_SIZE);
  const row = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (!row.current || !line.current) return;
    const current = row.current.querySelector<HTMLButtonElement>('[aria-current="page"]')!;
    const indicator = line.current;
    const align = () => {
      indicator.style.transform = `translateX(${current.offsetLeft + (current.offsetWidth - 20) / 2}px)`;
    };
    align();
    const observer = new ResizeObserver(align);
    observer.observe(row.current);
    observer.observe(current);
    return () => observer.disconnect();
  }, [page, total]);

  if (total <= 1) return null;
  const arrow = "shrink-0 size-11 text-xl text-primary cursor-pointer disabled:opacity-25 disabled:cursor-default";
  return (
    <nav aria-label="お知らせのページ" className="shrink-0 border-t border-primary/20 pt-1 pb-[calc(.5rem+env(safe-area-inset-bottom))]">
      <div className="mx-auto max-w-sm flex items-center justify-center px-1">
        <button type="button" aria-label="前のページ" className={arrow} disabled={page === 1} onClick={() => change(page - 1)}>←</button>
        <div ref={row} className="relative flex flex-1 items-center justify-center tabular-nums text-sm">
          {pageNumbers(page, total).map((n, index) => n ? (
            <button type="button" key={n} aria-label={n + "ページ目"} aria-current={page === n ? "page" : undefined}
              onClick={() => change(n)}
              className="h-11 min-w-0 max-w-12 flex-1 cursor-pointer text-foreground/70 aria-[current=page]:text-primary hover:text-primary">
              {String(n).padStart(2, "0")}
            </button>
          ) : <span key={"gap" + index} aria-hidden="true" className="text-foreground/50 text-xs">…</span>)}
          <span ref={line} className="pointer-events-none absolute bottom-1 left-0 h-px w-5 bg-primary motion-safe:transition-transform motion-safe:duration-300" />
        </div>
        <button type="button" aria-label="次のページ" className={arrow} disabled={page === total} onClick={() => change(page + 1)}>→</button>
      </div>
      <p role="status" className="text-center text-xs tabular-nums text-foreground/70">
        {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, count)} / 全{count}件
      </p>
    </nav>
  );
}
