"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import NewsPager, { PAGE_SIZE } from "./NewsPager";
import { fetchArticle, useArchiveIndex, type useNews, type Notice } from "../hooks/useNews";
import NewsBody from "./NewsBody";

const dateFormat = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo", year: "numeric", month: "2-digit", day: "2-digit",
});

const NEW_DURATION = 7 * 24 * 60 * 60 * 1000;

function NewBadge({ publishedAt }: { publishedAt: string }) {
  const published = Date.parse(publishedAt);
  const expires = published + NEW_DURATION;
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const remaining = expires - Date.now();
    if (remaining <= 0 || remaining > NEW_DURATION) return;
    const timer = window.setTimeout(() => setNow(Date.now()), remaining);
    return () => window.clearTimeout(timer);
  }, [expires]);

  if (!(published <= now && now < expires)) return null;
  return (
    <span className="inline-flex items-center rounded-sm bg-primary px-2 py-1 font-sans text-[0.65rem] font-bold leading-none tracking-[0.14em] text-primary-foreground">
      NEW
    </span>
  );
}

function Metadata({ item }: { item: Notice }) {
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs tracking-wider">
      <NewBadge key={item.publishedAt} publishedAt={item.publishedAt} />
      <time dateTime={item.publishedAt} className="tabular-nums text-primary">
        {dateFormat.format(new Date(item.publishedAt)).replaceAll("/", ".")}
      </time>
      {item.category && <span className="border-l border-primary/40 pl-4 text-foreground/70 [overflow-wrap:anywhere]">{item.category}</span>}
    </span>
  );
}

function ProductDetail({ item }: { item: Notice }) {
  const [failed, setFailed] = useState(false);
  const image = !failed && item.image?.url ? item.image : null;
  const price = item.price?.trim() || "";
  const amount = price.replace(/^[¥￥]\s*/, "").replaceAll(",", "").replace(/円$/, "");
  const numeric = /^\d+$/.test(amount);
  const link = item.productUrl?.trim();
  let validLink = false;
  if (link) {
    try { validLink = new URL(link).protocol === "https:"; }
    catch { /* URLが不正な場合はリンクを表示しない */ }
  }

  return (
    <>
      <div className={`grid gap-6 items-center border-b border-primary/25 pb-6 ${image ? "md:grid-cols-2 md:gap-9" : ""}`}>
        {image && (
          <div className="min-w-0 overflow-hidden">
            <img src={image.url} alt={image.alt || item.title} width={image.width} height={image.height}
              className="block w-full h-auto motion-safe:transition-transform motion-safe:duration-700 motion-safe:hover:scale-105"
              onError={() => setFailed(true)} />
          </div>
        )}
        <div className="min-w-0 [overflow-wrap:anywhere]">
          <Metadata item={item} />
          <h3 className="mt-4 text-xl md:text-2xl font-normal tracking-wide leading-relaxed">{item.title}</h3>
          {(price || item.volume) && (
            <div className="mt-5 flex items-baseline flex-wrap gap-x-5 gap-y-2">
              {price && <p className="text-xl text-primary tabular-nums">
                {numeric ? "¥" + Number(amount).toLocaleString("ja-JP") : price}
                {!price.includes("税込") && <span className="ml-1 text-xs text-foreground/70">税込</span>}
              </p>}
              {item.volume && <span className="text-sm tracking-wide text-foreground/75">{item.volume}</span>}
            </div>
          )}
          {item.inStore && <p className="mt-5 flex items-center gap-2 text-sm tracking-wide">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />店頭にて販売中
          </p>}
        </div>
      </div>
      <NewsBody item={item} />
      {validLink && <a href={link} target="_blank" rel="noopener noreferrer"
        className="mt-7 flex min-h-12 items-center justify-between border border-primary/60 px-5 text-sm tracking-wider text-primary hover:bg-primary/10">
        商品ページを見る <span aria-hidden="true">↗</span>
      </a>}
    </>
  );
}

function Headlines({ items, select, popup, grouped }: {
  items: Notice[]; select: (item: Notice) => void; popup?: boolean; grouped?: boolean;
}) {
  return (
    <ul className="border-t border-foreground/15">
      {items.map((item, i) => (
        <li key={item.id} className="border-b border-foreground/15">
          {grouped && (!i || monthOf(items[i - 1]) !== monthOf(item)) && (
            <h3 className="pt-4 text-lg tracking-widest text-primary">{monthOf(item).replace("/", "年")}月</h3>
          )}
          <button type="button" aria-haspopup={popup ? "dialog" : undefined}
            onClick={() => select(item)}
            className="group grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-5 text-left cursor-pointer font-sans hover:text-primary transition-colors">
            <Metadata item={item} />
            <span className="col-start-1 text-base leading-relaxed tracking-wide [overflow-wrap:anywhere]">{item.title}</span>
            <span aria-hidden="true" className="col-start-2 row-start-1 row-span-2 text-primary text-xl motion-safe:transition-transform motion-safe:group-hover:translate-x-1">→</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

type Feed = ReturnType<typeof useNews>;

const categories = ["", "お知らせ", "営業案内", "キャンペーン", "商品紹介"];

function CategoryFilters({ value, select }: { value: string; select: (value: string) => void }) {
  const group = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const active = group.current!.querySelector<HTMLButtonElement>('[aria-pressed="true"]')!;
    const place = () => {
      const strip = group.current!;
      gsap.set(line.current, { x: active.offsetLeft, y: active.offsetTop + active.offsetHeight - 2, width: active.offsetWidth });
      if (active.offsetLeft < strip.scrollLeft || active.offsetLeft + active.offsetWidth > strip.scrollLeft + strip.clientWidth) {
        strip.scrollLeft = active.offsetLeft - (strip.clientWidth - active.offsetWidth) / 2;
      }
    };
    const observer = new ResizeObserver(place);
    observer.observe(group.current!);
    observer.observe(active);
    return () => observer.disconnect();
  }, [value]);

  return (
    <div ref={group} role="group" aria-label="カテゴリーで絞り込み"
      className="relative mx-6 mb-3 flex shrink-0 flex-wrap gap-x-4 md:mx-12 md:gap-x-7 [@media(max-height:500px)]:flex-nowrap [@media(max-height:500px)]:overflow-x-auto">
      {categories.map(category => (
        <button type="button" key={category} aria-pressed={value === category}
          className="min-h-11 shrink-0 cursor-pointer text-xs md:text-sm text-foreground/70 aria-pressed:text-primary hover:text-primary"
          onClick={() => select(category)}>{category || "すべて"}</button>
      ))}
      <span ref={line} aria-hidden="true" className="absolute top-0 left-0 h-px bg-primary motion-safe:transition-[transform,width] motion-safe:duration-300" />
    </div>
  );
}

const monthOf = (item: Notice) => dateFormat.format(new Date(item.publishedAt)).slice(0, 7);

function Archive({ feed, initial, close }: { feed: Feed; initial: Notice | null; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const lastIndex = useRef(-1);
  const listTop = useRef(0);
  const [article, setArticle] = useState(initial);
  const product = article?.category === "商品紹介";
  const { index, loading, error, retry } = useArchiveIndex(feed);
  const [category, setCategory] = useState("");
  const [month, setMonth] = useState("");
  const [page, setPage] = useState(1);
  const [detailError, setDetailError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const direction = useRef(0);
  const leaving = useRef<gsap.core.Tween | null>(null);
  const swipe = useRef<{
    x: number; y: number; pager: boolean; list: HTMLUListElement;
    dragging: boolean; reduced: boolean; width: number;
  } | null>(null);
  const suppressClick = useRef(false);
  const byCategory = category ? index.filter(item => item.category === category) : index;
  const months = [...new Set(byCategory.map(monthOf))];
  const matches = month ? byCategory.filter(item => monthOf(item) === month) : byCategory;
  const items = matches.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => {
    if (!article || article.body || article.richBody) return;
    const controller = new AbortController();
    fetchArticle(article.id, controller.signal).then(detail => {
      if (!controller.signal.aborted) {
        if (detail.richBody || detail.body) setArticle(detail);
        else setDetailError(true);
      }
    }).catch(() => { if (!controller.signal.aborted) setDetailError(true); });
    return () => controller.abort();
  }, [article, attempt]);

  function canSwipe(pager: boolean, step: number) {
    return pager
      ? page + step >= 1 && page + step <= Math.ceil(matches.length / PAGE_SIZE)
      : categories[categories.indexOf(category) + step] !== undefined;
  }

  function resetSwipe() {
    const start = swipe.current;
    swipe.current = null;
    if (!start?.dragging || start.reduced) return;
    gsap.to(start.list, {
      x: 0, duration: 0.32, ease: "power3.out", overwrite: true, clearProps: "transform",
    });
  }

  function navigate(next: number, filter = category, yearMonth = month, dragged = false) {
    if (leaving.current || loading || next < 1 || next > Math.max(1, Math.ceil(matches.length / PAGE_SIZE))) return;
    const filtering = filter !== category || yearMonth !== month;
    if (!filtering && page === next) return;
    const sign = filter !== category
      ? Math.sign(categories.indexOf(filter) - categories.indexOf(category))
      : filtering ? 0 : Math.sign(next - page);
    const area = viewport.current!;
    const list = area.querySelector("ul");
    const commit = () => {
      leaving.current = null;
      direction.current = sign;
      lastIndex.current = -1;
      listTop.current = area.scrollTop = 0;
      setPage(next);
      setCategory(filter);
      setMonth(yearMonth);
    };
    if (!list || matchMedia("(prefers-reduced-motion: reduce)").matches) return commit();
    leaving.current = gsap.to(list, {
      opacity: 0, x: -sign * (dragged ? area.clientWidth : 28),
      duration: dragged ? 0.22 : 0.15, ease: dragged ? "power2.out" : "power2.in",
      overwrite: true, onComplete: commit,
    });
  }

  useLayoutEffect(() => {
    if (article) return;
    const area = viewport.current!;
    const rows = area.querySelectorAll("li");
    const sign = direction.current;
    direction.current = 0;
    const motion = gsap.matchMedia();
    if (rows.length) motion.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from(rows, {
        opacity: 0, x: sign * 34, y: sign ? 0 : 9, duration: 0.4,
        stagger: { amount: 0.18 }, ease: "power3.out", clearProps: "opacity,transform",
      });
    });
    return () => {
      leaving.current?.kill();
      leaving.current = null;
      motion.revert();
    };
  }, [category, month, page, index, article]);

  useLayoutEffect(() => {
    const modal = dialog.current!;
    const html = document.documentElement;
    const previous = html.style.overflow;
    modal.showModal();
    html.style.overflow = "hidden";
    const motion = gsap.matchMedia();
    motion.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from(modal, { opacity: 0, y: 26, duration: 0.45, ease: "power3.out" });
    });
    return () => {
      motion.revert();
      modal.close();
      html.style.overflow = previous;
    };
  }, []);

  useLayoutEffect(() => {
    const area = viewport.current!;
    area.scrollTop = article ? 0 : listTop.current;
    const button = area.querySelectorAll<HTMLButtonElement>("li button")[lastIndex.current];
    const target = button ?? title.current;
    target?.focus({ preventScroll: true });
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tween = gsap.from(area, { opacity: 0, y: 8, duration: 0.32, ease: "power2.out" });
    return () => { tween.revert(); };
  }, [article]);

  return (
    <dialog ref={dialog} aria-labelledby="archive-title" data-lenis-prevent
      onClickCapture={e => {
        if (suppressClick.current && e.detail) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      onPointerDown={() => { suppressClick.current = false; }}
      onTouchStart={e => {
        resetSwipe();
        const target = e.target as Element;
        const list = viewport.current?.querySelector("ul");
        if (!list || article || loading || leaving.current || e.touches.length !== 1 || target.closest("select") || (window.visualViewport?.scale ?? 1) > 1) return;
        const pager = !!target.closest("nav");
        const tabs = target.closest<HTMLElement>('[role="group"]');
        if (tabs && tabs.scrollWidth > tabs.clientWidth) return;
        if (!pager && !tabs && !viewport.current?.contains(target)) return;
        const t = e.touches[0];
        swipe.current = {
          x: t.clientX, y: t.clientY, pager, list, width: list.clientWidth,
          dragging: false, reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
        };
      }}
      onTouchMove={e => {
        const start = swipe.current;
        if (!start) return;
        const t = e.touches[0];
        const dx = t.clientX - start.x;
        const dy = Math.abs(t.clientY - start.y);
        if (!start.dragging) {
          if (Math.max(Math.abs(dx), dy) < 8) return;
          if (Math.abs(dx) < dy * 1.4) return resetSwipe();
          start.dragging = true;
          suppressClick.current = true;
          gsap.killTweensOf(start.list);
        }
        if (start.reduced) return;
        const step = -Math.sign(dx);
        gsap.set(start.list, { x: canSwipe(start.pager, step) ? dx : dx * 0.16 });
      }}
      onTouchCancel={resetSwipe}
      onTouchEnd={e => {
        const start = swipe.current;
        if (!start?.dragging || article) return resetSwipe();
        const dx = e.changedTouches[0].clientX - start.x;
        if (Math.abs(dx) < Math.min(88, Math.max(42, start.width * 0.18))) return resetSwipe();
        const step = -Math.sign(dx);
        const next = categories[categories.indexOf(category) + step];
        if (!canSwipe(start.pager, step)) return resetSwipe();
        swipe.current = null;
        if (start.pager) navigate(page + step, category, month, true);
        else navigate(1, next, "", true);
      }}
      onCancel={e => { e.preventDefault(); close(); }}
      onClick={e => { if (e.target === e.currentTarget) close(); }}
      className="m-auto w-full max-w-none max-h-none bg-background text-foreground backdrop:bg-black/75 backdrop:backdrop-blur-sm md:max-w-3xl">
      <div className="flex h-dvh flex-col pt-[env(safe-area-inset-top)] md:h-[min(82dvh,48rem)] md:border md:border-primary/30">
        <div className="flex shrink-0 justify-between items-center gap-4 px-6 py-5 md:px-12 md:py-8 [@media(max-height:500px)]:py-1!">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-primary">{product ? "Product" : "News"}</p>
            <h2 ref={title} id="archive-title" tabIndex={-1} className="mt-2 text-xl md:text-2xl font-normal tracking-wider outline-none">
              {product ? "商品紹介" : article ? "お知らせ" : "お知らせ一覧"}
            </h2>
          </div>
          <button type="button" aria-label="お知らせを閉じる" onClick={close}
            className="size-11 rounded-full border border-primary/40 text-primary text-2xl cursor-pointer hover:border-primary">×</button>
        </div>
        {!article && <CategoryFilters value={category} select={value => {
          if (value !== category) navigate(1, value, "");
        }} />}
        <div ref={viewport} className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-6 md:px-12 pb-6"
          style={{ touchAction: article ? "auto" : "pan-y pinch-zoom" }}>
          {article ? (
            <article className="border-t border-primary/30 pt-6">
              {!article.richBody && !article.body ? (
                detailError ? <button type="button" className="text-primary min-h-11 block" onClick={() => {
                  setDetailError(false);
                  setAttempt(n => n + 1);
                }}>記事を再読み込み</button> : <p role="status">読み込み中…</p>
              ) : product ? <ProductDetail item={article} /> : <>
              <Metadata item={article} />
              <h3 className="mt-4 text-xl md:text-2xl font-normal leading-relaxed [overflow-wrap:anywhere]">{article.title}</h3>
              {article.image?.url && (
                <img src={article.image.url} width={article.image.width} height={article.image.height}
                  alt={article.image.alt || ""} className="mt-6 block w-full h-auto"
                  onError={event => { event.currentTarget.style.display = "none"; }} />
              )}
              <NewsBody item={article} />
              </>}
              <button type="button" onClick={() => setArticle(null)} className="mt-8 min-h-11 text-primary cursor-pointer text-sm tracking-wide">
                ← お知らせ一覧へ
              </button>
            </article>
          ) : (
            <>
              {index.length >= 12 && months.length > 0 && (
                <div className="flex justify-end mb-2">
                  <select value={month} aria-label="年月で絞り込み" className="bg-background text-sm text-foreground/80 min-h-11 px-2 cursor-pointer"
                    onChange={e => navigate(1, category, e.target.value)}>
                    <option value="">すべての年月</option>
                    {months.map(m => <option key={m} value={m}>{m.replace("/", "年")}月</option>)}
                  </select>
                </div>
              )}
              <Headlines key={category + month + page} grouped={index.length >= 6 && !month} items={items} select={item => {
                if (leaving.current) return;
                setDetailError(false);
                listTop.current = viewport.current!.scrollTop;
                lastIndex.current = items.indexOf(item);
                setArticle(item);
              }} />
              {loading && <p role="status" className="py-6 text-sm">読み込み中…</p>}
              {!loading && !items.length && !error && <p role="status" className="py-10 text-sm text-foreground/75">
                このカテゴリーの記事はまだありません。
              </p>}
              {error && <button type="button" onClick={retry} className="mt-4 min-h-11 text-primary cursor-pointer">過去の記事を再読み込み</button>}
            </>
          )}
        </div>
        {!article && <NewsPager page={page} count={matches.length} change={navigate} />}
      </div>
    </dialog>
  );
}

export default function News(feed: Feed) {
  const { items, preview } = feed;
  const [archive, setArchive] = useState<{ initial: Notice | null } | null>(null);
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    ScrollTrigger.refresh();
    if (location.hash === "#news") section.current?.scrollIntoView({ behavior: "instant" });
  }, []);

  function show(initial: Notice | null) {
    setArchive({ initial });
  }

  return (
    <section ref={section} id="news" aria-labelledby="news-heading" className="scroll-mt-20 bg-background">
      <div className="mx-auto max-w-6xl px-6">
        <div className="grid gap-7 border-b border-primary/20 py-14 md:grid-cols-[1fr_3fr] md:gap-12 md:py-20">
          <div>
            <p className="flex items-center gap-4 text-xs uppercase tracking-[0.4em] text-primary">
              News <span className="w-10 h-px bg-primary/60" />
            </p>
            <h2 id="news-heading" className="mt-3 font-serif text-2xl md:text-3xl font-light tracking-wider">お知らせ</h2>
            {preview && <p className="text-xs mt-4 text-primary">表示確認用のサンプルです</p>}
          </div>
          <div className="min-w-0">
            <Headlines items={items.slice(0, 3)} select={show} popup />
            <button type="button" aria-haspopup="dialog" onClick={() => show(null)}
              className="mt-4 ml-auto flex items-center gap-3 min-h-11 text-sm tracking-wide text-primary cursor-pointer">
              お知らせ一覧 <span aria-hidden="true">↗</span>
            </button>
          </div>
        </div>
      </div>
      {archive && <Archive feed={feed} initial={archive.initial} close={() => setArchive(null)} />}
    </section>
  );
}
