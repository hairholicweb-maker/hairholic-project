"use client";

import { useState, useEffect, useRef } from "react";
import News from "./components/News";
import { useNews } from "./hooks/useNews";
import AboutMotion from "./components/AboutMotion";
import RankingCarousel from "./components/RankingCarousel";
import StaffSection from "./components/StaffSection";
import FloatingReserveButton from "./components/FloatingReserveButton";
import {
  useGallery,
  useStaff,
  useFeaturedCourses,
  useSiteSettings,
  useAbout,
  useMenuCategoriesCMS,
  useAccess,
} from "./hooks/useMicroCMS";
import gsap from "gsap";
import { usePageScroll } from "./hooks/usePageScroll";
import { useMenuAnimation } from "./hooks/useMenuAnimation";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import MobileMenu from "./components/MobileMenu";
import Gallery from "./components/Gallery";

export default function Page() {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const news = useNews();
  const { galleryImages, discardImage } = useGallery();

  // ── MicroCMS フック ────────────────────────────────────────
  const { settings } = useSiteSettings();
  const { about } = useAbout();
  const { menuCats } = useMenuCategoriesCMS();
  const { courses } = useFeaturedCourses();
  const { staff } = useStaff();
  const { access } = useAccess();

  // Refs for GSAP animations
  const heroFullOverlayRef = useRef<HTMLDivElement>(null);
  const heroTitleRef = useRef<HTMLDivElement>(null);
  const heroLetterRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const heroSubtitleRef = useRef<HTMLParagraphElement>(null);
  const heroButtonRef = useRef<HTMLAnchorElement>(null);
  const scrollIconRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const smoothScrollTo = usePageScroll(headerRef);
  const pendingSection = useRef<string | undefined>(undefined);
  useEffect(() => {
    const id = pendingSection.current;
    if (mobileMenuOpen || !id) return;
    const frame = requestAnimationFrame(() => {
      pendingSection.current = undefined;
      smoothScrollTo(id);
    });
    return () => cancelAnimationFrame(frame);
  }, [mobileMenuOpen, smoothScrollTo]);
  const menuListRef = useMenuAnimation(openKey, smoothScrollTo);
  const backToTopRef = useRef<HTMLButtonElement>(null);
  const heroBgRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // ─── スクロール位置をスロットル保存（beforeunload だけだとモバイルで不発の場合あり） ────
    let scrollSaveTimer: ReturnType<typeof setTimeout> | null = null;
    const onScrollSave = () => {
      if (scrollSaveTimer) clearTimeout(scrollSaveTimer);
      scrollSaveTimer = setTimeout(() => {
        try { sessionStorage.setItem('hairholic_scroll', String(window.scrollY)); } catch {}
      }, 200);
    };
    window.addEventListener('scroll', onScrollSave, { passive: true });
    const onBeforeUnload = () => {
      if (scrollSaveTimer) clearTimeout(scrollSaveTimer);
      try { sessionStorage.setItem('hairholic_scroll', String(window.scrollY)); } catch {}
    };
    window.addEventListener('beforeunload', onBeforeUnload);

    // ─── セッション初回のみヒーローアニメーションを再生 ────────
    let introPlayed = false;
    try { introPlayed = sessionStorage.getItem('hairholic_intro') === '1'; } catch {}

    if (introPlayed) {
      try {
        const y = parseInt(sessionStorage.getItem('hairholic_scroll') || '0', 10);
        if (y > 0) {
          window.scrollTo({ top: y, behavior: "instant" });
        }
      } catch {}
      document.documentElement.style.opacity = ''; // スクロール完了後にページを表示

      // 全要素を最終状態に即セット（アニメーションをスキップ）
      if (headerRef.current)     gsap.set(headerRef.current,     { opacity: 1, y: 0 });
      if (heroButtonRef.current) gsap.set(heroButtonRef.current, { opacity: 1, y: 0 });
      if (heroFullOverlayRef.current) heroFullOverlayRef.current.style.display = "none";
      const skipLetters = heroLetterRefs.current.filter((el): el is HTMLSpanElement => el !== null);
      if (skipLetters.length > 0) gsap.set(skipLetters, { clearProps: "clipPath" });
      if (heroSubtitleRef.current) gsap.set(heroSubtitleRef.current, { clipPath: "inset(0 0% 0 0)" });
      if (scrollIconRef.current)  gsap.set(scrollIconRef.current, { opacity: 1 });
      return;
    }

    // 次回アクセス時はスキップするようにフラグを立てる
    try { sessionStorage.setItem('hairholic_intro', '1'); } catch {}

    // ─── GSAP で初期状態を設定（JSX inline style に頼らない） ────
    if (headerRef.current)     gsap.set(headerRef.current,     { opacity: 0, y: -16 });
    if (heroButtonRef.current) gsap.set(heroButtonRef.current, { opacity: 0, y: 16 });
    if (scrollIconRef.current) gsap.set(scrollIconRef.current, { opacity: 0, y: 8 });

    if (heroFullOverlayRef.current) {
      gsap.set(heroFullOverlayRef.current, { opacity: 1 });
    }

    const letters = heroLetterRefs.current.filter((el): el is HTMLSpanElement => el !== null);
    if (letters.length > 0) {
      gsap.set(letters, { clipPath: "inset(0 105% 0 0)" });
      gsap.to(letters, {
        clipPath: "inset(0 0% 0 0)",
        duration: 0.35,
        stagger: 0.07,
        ease: "power2.inOut",
        delay: 0.1,
      });
    }

    // オーバーレイをシンプルにフェードアウト（フロストグラスボックスなし）
    const clipTimer = setTimeout(() => {
      if (!heroFullOverlayRef.current) return;
      gsap.to(heroFullOverlayRef.current, {
        opacity: 0,
        duration: 0.7,
        ease: "power2.inOut",
        onComplete: () => {
          if (heroFullOverlayRef.current) heroFullOverlayRef.current.style.display = "none";
        },
      });
    }, 1000);

    const fallbackTimer = setTimeout(() => {
      if (heroFullOverlayRef.current) heroFullOverlayRef.current.style.display = "none";
    }, 2200);

    if (heroSubtitleRef.current) {
      gsap.to(heroSubtitleRef.current, {
        clipPath: "inset(0 0% 0 0)",
        duration: 0.55,
        delay: 1.3,
        ease: "power2.inOut",
      });
    }

    if (heroButtonRef.current) {
      gsap.fromTo(
        heroButtonRef.current,
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.45, delay: 1.6, ease: "power2.out" }
      );
    }
    if (headerRef.current) {
      gsap.fromTo(
        headerRef.current,
        { opacity: 0, y: -16 },
        { opacity: 1, y: 0, duration: 0.45, delay: 1.6, ease: "power2.out" }
      );
    }

    if (scrollIconRef.current) {
      gsap.fromTo(
        scrollIconRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.4, delay: 1.9, ease: "power2.out" }
      );
    }

    return () => {
      clearTimeout(clipTimer);
      clearTimeout(fallbackTimer);
      if (scrollSaveTimer) clearTimeout(scrollSaveTimer);
      window.removeEventListener('scroll', onScrollSave);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, []);

  // ─── スクロールリビール ─────────────────────────────────────
  useEffect(() => {
    const targets = Array.from(document.querySelectorAll("[data-reveal]")) as HTMLElement[];

    const isMobile = !window.matchMedia("(hover: hover)").matches;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target as HTMLElement;
          const delay = parseFloat(el.dataset.revealDelay || "0") * (isMobile ? 0.5 : 1);
          const dir = el.dataset.revealDir || "";
          const tag = el.tagName.toLowerCase();
          const isHeading = /^h[1-6]$/.test(tag);
          const isLabel = tag === "span";

          if (isHeading) {
            gsap.fromTo(el,
              { opacity: 0, y: isMobile ? 10 : 18 },
              { opacity: 1, y: 0, duration: isMobile ? 0.6 : 1.3, delay, ease: "power3.out" }
            );
          } else if (isLabel) {
            gsap.fromTo(el,
              { opacity: 0, y: -4 },
              { opacity: 1, y: 0, duration: isMobile ? 0.45 : 0.9, delay, ease: "power3.out" }
            );
          } else if (dir === "right") {
            if (isMobile) {
              // SP：シンプルフェード（clipPath/scale なし）
              gsap.to(el, { opacity: 1, duration: 0.5, delay, ease: "power2.out",
                onComplete: () => { gsap.set(el, { clearProps: "clipPath,scale" }); } });
            } else {
              gsap.to(el, {
                opacity: 1, clipPath: "inset(0 0 0% 0)", scale: 1.0,
                duration: 1.5, delay, ease: "power3.inOut",
                onComplete: () => { gsap.set(el, { clearProps: "clipPath,scale" }); },
              });
            }
          } else if (dir === "left") {
            gsap.to(el, {
              opacity: 1, x: 0,
              duration: isMobile ? 0.5 : 1.2, delay, ease: "power3.out",
            });
          } else {
            gsap.to(el, {
              opacity: 1, y: 0,
              duration: isMobile ? 0.5 : 1.1, delay, ease: "power3.out",
            });
          }
          observer.unobserve(el);
        });
      },
      { threshold: 0, rootMargin: "0px 0px -40px 0px" }
    );
    targets.forEach((el) => {
      const tag = el.tagName.toLowerCase();
      const dir = el.dataset.revealDir || "";
      const isHeading = /^h[1-6]$/.test(tag);
      const isLabel = tag === "span";
      if (isHeading || isLabel) {
        gsap.set(el, { opacity: 0 });
      } else if (dir === "right") {
        gsap.set(el, isMobile ? { opacity: 0 } : { opacity: 0, clipPath: "inset(0 0 100% 0)", scale: 1.06 });
      } else if (dir === "left") {
        gsap.set(el, { opacity: 0, x: -24 });
      } else {
        gsap.set(el, { opacity: 0, y: 20 });
      }
      observer.observe(el);
    });

    // スクロール復元時など、すでに画面外（上）に出た要素は即座に表示
    requestAnimationFrame(() => {
      targets.forEach(el => {
        if (el.getBoundingClientRect().bottom < 0) {
          observer.unobserve(el);
          gsap.set(el, { clearProps: "opacity,y,x,clipPath,scale" });
        }
      });
    });

    return () => observer.disconnect();
  }, []);

  // ─── メニューアコーディオン行 cascade reveal（CMS読込後） ────
  useEffect(() => {
    if (menuCats.length === 0) return;
    const rows = Array.from(document.querySelectorAll("[data-menu-row]")) as HTMLElement[];
    if (rows.length === 0) return;

    rows.forEach(r => gsap.set(r, { opacity: 0, x: 28 }));

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        gsap.fromTo(rows,
          { opacity: 0, x: 28 },
          {
            opacity: 1, x: 0,
            duration: 0.6,
            stagger: { each: 0.1, ease: "power2.in" },
            ease: "power3.out",
          }
        );
      });
    }, { threshold: 0, rootMargin: "0px 0px -40px 0px" });

    if (rows[0]) observer.observe(rows[0]);
    return () => observer.disconnect();
  }, [menuCats]);

  // ─── トップへ戻るボタン ──────────────────────────────────────
  useEffect(() => {
    const btn = backToTopRef.current;
    if (!btn) return;
    let visible = false;
    const bar = progressRef.current!;
    const ring = btn.querySelector("circle")!;
    let range = 0;
    const onScroll = () => {
      if (document.body.style.position === "fixed") return;
      const progress = range > 0 ? Math.min(1, Math.max(0, window.scrollY / range)) : 0;
      bar.style.transform = `scaleX(${progress})`;
      ring.style.strokeDashoffset = String(119.38 * (1 - progress));
      const shouldShow = window.scrollY > window.innerHeight - 64;
      if (shouldShow === visible) return;
      visible = shouldShow;
      gsap.to(btn, {
        opacity: shouldShow ? 1 : 0,
        y: shouldShow ? 0 : 16,
        duration: 0.35,
        ease: "power2.out",
        onStart: () => { if (shouldShow) btn.style.pointerEvents = "auto"; },
        onComplete: () => { if (!shouldShow) btn.style.pointerEvents = "none"; },
      });
    };
    const measure = () => {
      range = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      onScroll();
    };
    const resize = new ResizeObserver(measure);
    resize.observe(document.body);
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      resize.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // ─── ヒーロー背景パララックス（scroll Y + mouse X） ─────────
  useEffect(() => {
    const bg = heroBgRef.current;
    if (!bg) return;

    const isPC = window.matchMedia("(hover: hover)").matches;

    // スクロール → Y 軸移動（PC のみ：SP ではスクロール中の JS 実行を排除）
    let onScroll: (() => void) | null = null;
    if (isPC) {
      onScroll = () => { gsap.set(bg, { y: window.scrollY * 0.18 }); };
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    // マウス → X 軸微移動（PC のみ）
    let onMouse: ((e: MouseEvent) => void) | null = null;
    if (isPC) {
      onMouse = (e: MouseEvent) => {
        if (window.scrollY > window.innerHeight * 0.8) return;
        const dx = ((e.clientX - window.innerWidth / 2) / window.innerWidth) * 2;
        gsap.to(bg, { x: dx * 14, duration: 2.0, ease: "power2.out" });
      };
      window.addEventListener("mousemove", onMouse);
    }

    return () => {
      if (onScroll) window.removeEventListener("scroll", onScroll);
      if (onMouse) window.removeEventListener("mousemove", onMouse);
    };
  }, []);


  // ─── ヘッダー：スクロール後に背景表示 ──────────────────────
  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const onScroll = () => {
      if (window.scrollY > 80) {
        header.classList.add("header-scrolled");
      } else {
        header.classList.remove("header-scrolled");
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // ─── リッチアニメーション（ScrollTrigger + カーソル + チルト） ──
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const isMobile = !window.matchMedia("(hover: hover)").matches;

    let introPlayed = false;
    try { introPlayed = sessionStorage.getItem('hairholic_intro') === '1'; } catch {}

    ScrollTrigger.config({ limitCallbacks: true });

    const cleanups: (() => void)[] = [];

    // ── GSAP ScrollTrigger アニメーション ──
    const ctx = gsap.context(() => {

      // 1-1. Hero 背景ズームアウト（初回訪問かつPC のみ）
      if (!introPlayed && !isMobile && heroBgRef.current) {
        gsap.fromTo(heroBgRef.current,
          { scale: 1.12 },
          { scale: 1, duration: 2.5, ease: "power2.out", delay: 0.5 }
        );
      }

      // 1-3. Hero スクロールフェードアウト（SP は opacity のみ・scale は省略）
      gsap.to("#hero", {
        opacity: 0,
        ...(isMobile ? {} : { scale: 0.97 }),
        scrollTrigger: {
          trigger: "#hero",
          start: "65% top",
          end: "bottom top",
          scrub: isMobile ? 1 : 0.5,
        },
      });

      // 7-1. 予約ゴールドライン
      const resLines = gsap.utils.toArray<HTMLElement>(".reservation-line-top, .reservation-line-bottom");
      if (resLines.length > 0) {
        gsap.to(resLines, {
          scaleX: 1,
          duration: 1.0,
          ease: "power3.inOut",
          stagger: 0.3,
          scrollTrigger: { trigger: "#reservation", start: "top 80%" },
        });
      }

      // 9. セクション区切りライン
      gsap.utils.toArray<HTMLElement>(".section-divider-line").forEach(line => {
        gsap.to(line, {
          width: "80%",
          duration: 1.2,
          ease: "power3.inOut",
          scrollTrigger: { trigger: line, start: "top 85%" },
        });
      });
    });

    // 4-1. スタッフカード 3D チルト（PC のみ）
    if (!isMobile) {
      let activeCard: HTMLElement | null = null;
      const onDocMove = (e: MouseEvent) => {
        const card = (e.target as HTMLElement).closest("[data-staff-card]") as HTMLElement | null;
        if (card) {
          activeCard = card;
          const rect = card.getBoundingClientRect();
          const cx = (e.clientX - rect.left) / rect.width - 0.5;
          const cy = (e.clientY - rect.top) / rect.height - 0.5;
          gsap.to(card, {
            rotateY: cx * 7, rotateX: -cy * 7,
            transformPerspective: 900, duration: 0.35, ease: "power2.out",
          });
        } else if (activeCard) {
          gsap.to(activeCard, {
            rotateX: 0, rotateY: 0, duration: 0.6,
            ease: "elastic.out(1, 0.5)", clearProps: "transform",
          });
          activeCard = null;
        }
      };
      document.addEventListener("mousemove", onDocMove);
      cleanups.push(() => document.removeEventListener("mousemove", onDocMove));
    }

    // 10. カスタムカーソル（PC のみ）
    if (!isMobile) {
      const cursor = document.querySelector(".custom-cursor") as HTMLElement | null;
      const cursorDot = document.querySelector(".custom-cursor-dot") as HTMLElement | null;
      if (cursor && cursorDot) {
        let initialized = false;
        const onMove = (e: MouseEvent) => {
          if (!initialized) {
            gsap.set([cursor, cursorDot], { opacity: 1 });
            gsap.set(cursor, { x: e.clientX, y: e.clientY });
            gsap.set(cursorDot, { x: e.clientX, y: e.clientY });
            initialized = true;
          }
          gsap.to(cursor, { x: e.clientX, y: e.clientY, duration: 0.5, ease: "power3.out" });
          gsap.to(cursorDot, { x: e.clientX, y: e.clientY, duration: 0.15, ease: "power2.out" });
        };
        const onOver = (e: MouseEvent) => {
          if ((e.target as HTMLElement).closest("a, button")) {
            gsap.to(cursor, { scale: 2.5, opacity: 0.5, duration: 0.25 });
          }
        };
        const onOut = (e: MouseEvent) => {
          if ((e.target as HTMLElement).closest("a, button")) {
            gsap.to(cursor, { scale: 1, opacity: 1, duration: 0.25 });
          }
        };
        document.addEventListener("mousemove", onMove);
        document.addEventListener("mouseover", onOver);
        document.addEventListener("mouseout", onOut);
        cleanups.push(
          () => document.removeEventListener("mousemove", onMove),
          () => document.removeEventListener("mouseover", onOver),
          () => document.removeEventListener("mouseout", onOut),
        );
      }
    }

    return () => {
      ctx.revert();
      cleanups.forEach(fn => fn());
    };
  }, []);

  // ナビゲーション項目（CMS連動）
  const navSections = [
    ...(news.items.length ? [{ id: "news", label: "お知らせ", en: "News" }] : []),
    { id: "about",   label: settings.aboutTitle,   en: "About"   },
    { id: "menu",    label: settings.menuTitle,     en: "Menu"    },
    { id: "staff",   label: settings.staffTitle,    en: "Staff"   },
    ...(galleryImages.length ? [{ id: "gallery", label: settings.galleryTitle || "ギャラリー", en: "Gallery" }] : []),
    { id: "access",  label: settings.accessTitle,   en: "Access"  },
  ];

  return (
    <>
      {/* ── カスタムカーソル（デスクトップのみ）── */}
      <div
        className="custom-cursor fixed top-0 left-0 pointer-events-none z-9999 hidden md:block"
        style={{ width: "12px", height: "12px", borderRadius: "50%", border: "1px solid oklch(0.78 0.12 75)", transform: "translate(-50%, -50%)", opacity: 0 }}
      />
      <div
        className="custom-cursor-dot fixed top-0 left-0 pointer-events-none z-9999 hidden md:block"
        style={{ width: "4px", height: "4px", borderRadius: "50%", background: "oklch(0.78 0.12 75)", transform: "translate(-50%, -50%)", opacity: 0 }}
      />

      {/* ─── HEADER ─────────────────────────────────── */}
      <header
        ref={headerRef}
        className="fixed top-0 left-0 right-0 z-[1000]"
      >
        <nav className="flex justify-between items-center px-[5%] py-4 max-w-[1400px] mx-auto relative">

          {/* ── ロゴ ── */}
          <a
            href="/"
            onClick={(e) => { e.preventDefault(); smoothScrollTo("hero"); }}
            className="font-serif text-white no-underline inline-flex shrink-0 cursor-pointer"
            style={{ fontSize: "1.6rem", fontWeight: 400, letterSpacing: "0.12em" }}
          >
            HAIRHOLIC
          </a>

          {/* ── デスクトップナビ（lg+） ── */}
          <ul className="hidden lg:flex items-center gap-6 xl:gap-10 list-none m-0 p-0">
            {navSections.map(({ id, en }) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  onClick={(e) => { e.preventDefault(); smoothScrollTo(id); }}
                  className="text-foreground/60 hover:text-primary transition-colors duration-200 no-underline font-sans font-medium"
                  style={{ fontSize: "0.68rem", letterSpacing: "0.28em", textTransform: "uppercase" }}
                >
                  {en}
                </a>
              </li>
            ))}
          </ul>

          <button
            type="button"
            aria-label="メニューを開く"
            aria-haspopup="dialog"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen(true)}
            className="hamburger-btn grid size-11 content-center justify-items-center gap-2 cursor-pointer lg:hidden"
          >
            <span className="h-px w-6 bg-white" />
            <span className="h-px w-6 bg-white" />
          </button>
        </nav>
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px]">
          <div ref={progressRef} className="h-full origin-left bg-linear-to-r from-primary via-[#ebc887] to-[#ffe1a6] shadow-[0_0_8px_#d4af3766]"
            style={{ transform: "scaleX(0)" }} />
        </div>
      </header>

      {mobileMenuOpen && (
        <MobileMenu sections={navSections} onClose={id => {
          pendingSection.current = id;
          setMobileMenuOpen(false);
        }} />
      )}

      <main>
        {/* ─── HERO ─────────────────────────────────── */}
        <section id="hero" className="relative h-screen w-full overflow-hidden bg-background">
          {/* JS パララックス背景 */}
          <div
            ref={heroBgRef}
            className="absolute left-0 right-0"
            style={{
              top: "-8%", height: "116%",
              backgroundImage: `url('${settings.heroBgImage?.url ?? '/images/hero-bg.jpg'}')`,
              backgroundSize: "cover", backgroundPosition: "center 40%",
              zIndex: 0, willChange: "transform",
            }}
          />
          {/* ボトムグラデーション（スクロール誘導の可読性用） */}
          <div
            className="absolute inset-x-0 bottom-0 h-64 pointer-events-none"
            style={{ background: "linear-gradient(to top, rgba(10,10,10,0.75), transparent)", zIndex: 1 }}
          />
          {/* 常時表示の暗いオーバーレイ（コントラスト確保） */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{ background: "rgba(0,0,0,0.52)", zIndex: 1 }}
          />
          {/* 入場アニメーション用フルオーバーレイ */}
          <div
            ref={heroFullOverlayRef}
            className="absolute inset-0 pointer-events-none"
            style={{ background: "rgba(10,10,10,0.92)", zIndex: 2 }}
          />

          {/* コンテンツ */}
          <div
            className="relative flex flex-col items-center justify-center h-full px-6 text-center"
            style={{ zIndex: 3 }}
          >
            {/* サブラベル（タイトル上） */}
            <p
              ref={heroSubtitleRef}
              className="font-sans m-0 mb-8"
              style={{
                color: "rgba(200,169,110,0.85)",
                fontSize: "clamp(0.72rem, 1.6vw, 0.88rem)",
                letterSpacing: "0.45em",
                textTransform: "uppercase",
                clipPath: "inset(0 105% 0 0)",
              }}
            >
              Men&apos;s Barber in Nagasaki
            </p>

            {/* タイトル */}
            <div ref={heroTitleRef} className="mb-6">
              <h1
                className="font-serif hero-title inline-flex"
                style={{
                  fontSize: "clamp(2.8rem, 9vw, 11rem)",
                  fontWeight: 300,
                  letterSpacing: "0.12em",
                  lineHeight: 1,
                  margin: 0,
                }}
              >
                {"HAIRHOLIC".split("").map((letter, i) => (
                  <span key={i} ref={el => { heroLetterRefs.current[i] = el; }} style={{ display: "inline-block" }}>
                    {letter}
                  </span>
                ))}
              </h1>
            </div>

            {/* ゴールドディバイダー */}
            <div className="w-16 h-px mb-4" style={{ background: "rgba(200,169,110,0.5)" }} />

            {/* EST. */}
            <p
              className="font-sans m-0 mb-10"
              style={{ color: "rgba(255,255,255,0.45)", fontSize: "0.72rem", letterSpacing: "0.4em", textTransform: "uppercase" }}
            >
              Est. 2023
            </p>

            {/* 予約ボタン */}
            <a
              ref={heroButtonRef}
              href="#reservation"
              className="inline-block border border-primary text-primary no-underline text-xs font-sans font-medium tracking-[0.3em] uppercase transition-colors duration-300 hover:bg-primary hover:text-primary-foreground"
              style={{ padding: "14px 48px" }}
              onClick={(e) => { e.preventDefault(); smoothScrollTo("reservation"); }}
            >
              ご予約はこちら
            </a>
          </div>

          {/* スクロール誘導（縦ライン + CSS アニメーションドット） */}
          <div
            ref={scrollIconRef}
            className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-3 cursor-pointer"
            style={{ zIndex: 3 }}
            onClick={() => smoothScrollTo(news.items.length ? "news" : "about")}
          >
            <span
              className="font-sans"
              style={{ color: "rgba(255,255,255,0.32)", fontSize: "0.55rem", letterSpacing: "0.35em", textTransform: "uppercase" }}
            >
              Scroll
            </span>
            <div className="w-px h-14 relative overflow-hidden" style={{ background: "rgba(200,169,110,0.2)" }}>
              <div className="w-px h-5 absolute top-0 left-0 hero-scroll-dot" style={{ background: "rgba(200,169,110,0.8)" }} />
            </div>
          </div>

          <style>{`
            .hero-title {
              color: rgba(255, 255, 255, 0.95);
              text-shadow: 0 2px 40px rgba(0, 0, 0, 0.4);
            }
            @keyframes heroScrollDown {
              0%   { transform: translateY(-100%); opacity: 0; }
              12%  { opacity: 1; }
              75%  { opacity: 1; }
              90%  { opacity: 0; }
              100% { transform: translateY(350%); opacity: 0; }
            }
            .hero-scroll-dot {
              animation: heroScrollDown 2.2s ease-in-out infinite;
            }
          `}</style>
        </section>

        <div>

          {news.items.length > 0 && <News {...news} />}

          {/* ── ABOUT ── */}
          <AboutMotion about={about} title={settings.aboutTitle} />

          {/* ── セクション区切り ── */}
          <div className="section-divider w-full flex justify-center py-3">
            <div className="section-divider-line h-px bg-primary/30" style={{ width: 0 }} />
          </div>

          {/* ── MENU ── */}
          <section id="menu" className="py-28 md:py-36 bg-secondary">
            <div className="mx-auto max-w-6xl px-6">
              {/* 見出し */}
              <div className="mb-16">
                <p className="mb-3 text-xs tracking-[0.4em] uppercase text-primary" data-reveal>Menu</p>
                <div className="w-12 h-px bg-primary mb-6" />
                <h2 className="font-serif text-2xl md:text-3xl lg:text-4xl font-light tracking-wider text-foreground text-balance m-0" data-reveal data-reveal-delay="0.1">
                  {settings.menuTitle}
                </h2>
              </div>
              {/* アコーディオン */}
              <div ref={menuListRef} className="border-b border-foreground/20">
                {menuCats.map((category) => {
                  const key = category.categoryKey;
                  const isOpen = openKey === key;
                  return (
                    <div
                      key={category.id}
                      data-menu-row={key}
                      className={`relative border-t transition-colors duration-300 ${isOpen ? "border-primary/70" : "border-foreground/20"}`}
                    >
                      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-px h-px overflow-hidden">
                        <div data-menu-light className="h-full w-1/4 bg-linear-to-r from-transparent via-[#ffe6a3] to-transparent opacity-0" />
                      </div>
                      <button
                        onClick={() => setOpenKey(prev => prev === key ? null : key)}
                        aria-expanded={isOpen}
                        className="w-full flex justify-between items-center gap-4 py-7 md:py-9 text-left cursor-pointer text-foreground hover:text-primary aria-expanded:text-primary transition-colors duration-300"
                      >
                        <span className="font-sans text-lg md:text-xl font-normal tracking-[0.08em]">
                          {category.categoryTitle.trim()}
                        </span>
                        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" stroke="currentColor" className="shrink-0 text-primary">
                          <path d="M2 10H18" />
                          <path d="M10 2V18" className="origin-center" />
                        </svg>
                      </button>
                      <div data-menu-panel inert={!isOpen} aria-hidden={!isOpen} className="h-0 overflow-hidden">
                        <div className="pt-1 pb-9 md:pb-12">
                          <div className="flex flex-col gap-6 md:gap-8">
                            {category.items.map((item, itemIdx) => (
                              <div
                                key={item.fieldId ?? `${category.id}-item-${itemIdx}`}
                                data-menu-item
                              >
                                <div className="flex items-baseline justify-between gap-4">
                                  <span data-title className="text-sm md:text-base tracking-wide text-foreground leading-relaxed break-words min-w-0">
                                    {item.title.split('+').map((part, j, arr) => (
                                      <span key={j}>
                                        {part.trim()}
                                        {j < arr.length - 1 && (
                                          <span className="text-primary/50 mx-1">/</span>
                                        )}
                                      </span>
                                    ))}
                                  </span>
                                  <span data-price className="flex w-[9ch] shrink-0 items-baseline gap-1 font-sans text-base md:text-lg font-medium leading-relaxed lining-nums tabular-nums tracking-normal text-primary">
                                    {/^[¥￥]/.test(item.price.trim()) && <span>¥</span>}
                                    <span className="min-w-0 flex-1 text-left [overflow-wrap:anywhere]">
                                      {item.price.trim().replace(/^[¥￥]\s*/, "")}
                                    </span>
                                  </span>
                                </div>
                                {item.comment && (
                                  <span data-comment className="text-xs md:text-sm text-foreground/65 block mt-1.5 leading-relaxed">
                                    {item.comment}
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="text-xs text-muted-foreground text-center mt-10">※ 料金はすべて税込表示です。</p>
              {courses.length > 0 && (
                <section aria-labelledby="recommend-title" className="mt-14 md:mt-20">
                  <h3 id="recommend-title" className="mb-6 font-sans text-lg md:text-xl font-normal tracking-[0.08em] text-primary">
                    おすすめ
                  </h3>
                  <RankingCarousel courses={courses} onReserve={() => smoothScrollTo("reservation")} />
                </section>
              )}
            </div>
          </section>

          {/* ── セクション区切り ── */}
          <div className="section-divider w-full flex justify-center py-3">
            <div className="section-divider-line h-px bg-primary/30" style={{ width: 0 }} />
          </div>

          {/* ── STAFF ── */}
          <section id="staff" className="py-28 md:py-36 bg-background">
            <div className="mx-auto max-w-6xl px-6">
              <div className="mb-16">
                <p className="mb-3 text-xs tracking-[0.4em] uppercase text-primary" data-reveal>Staff</p>
                <div className="w-12 h-px bg-primary mb-6" />
                <h2 className="font-serif text-2xl md:text-3xl lg:text-4xl font-light tracking-wider text-foreground text-balance m-0" data-reveal data-reveal-delay="0.1">
                  {settings.staffTitle}
                </h2>
              </div>
              <StaffSection staff={staff} />
            </div>
          </section>

          {/* ── セクション区切り ── */}
          <div className="section-divider w-full flex justify-center py-3">
            <div className="section-divider-line h-px bg-primary/30" style={{ width: 0 }} />
          </div>

          {galleryImages.length > 0 && (
            <Gallery images={galleryImages} title={settings.galleryTitle} onFailure={discardImage} />
          )}

          {/* ── ACCESS ── */}
          <section id="access" className="py-28 md:py-36 bg-background">
            <div className="mx-auto max-w-6xl px-6">
              <div className="mb-16">
                <p className="mb-3 text-xs tracking-[0.4em] uppercase text-primary" data-reveal>Access</p>
                <div className="w-12 h-px bg-primary mb-6" />
                <h2 className="font-serif text-2xl md:text-3xl lg:text-4xl font-light tracking-wider text-foreground text-balance m-0" data-reveal data-reveal-delay="0.1">
                  {settings.accessTitle}
                </h2>
              </div>
              <div className="grid lg:grid-cols-2 gap-14 items-start">

                {/* ─ サロン情報 ─ */}
                <div data-reveal data-reveal-dir="left">
                  {[
                    { label: "電話番号", content: <a href={`tel:${access.tel}`} className="text-primary text-sm no-underline border-b border-primary/40 pb-px">{access.tel}</a> },
                    { label: "住所",     content: <p className="text-sm text-muted-foreground leading-relaxed m-0">{access.address}</p> },
                    { label: "アクセス", content: <p className="text-sm text-muted-foreground leading-relaxed m-0">{access.directions}</p> },
                    { label: "営業時間", content: <p className="text-sm text-muted-foreground leading-relaxed m-0">{access.hours}</p> },
                    { label: "定休日",   content: <p className="text-sm text-muted-foreground leading-relaxed m-0">{access.regularHoliday}</p> },
                    { label: "支払い",   content: <p className="text-sm text-muted-foreground leading-relaxed m-0">{access.payment}</p> },
                    { label: "その他",   content: <p className="text-sm text-muted-foreground leading-relaxed m-0">{access.notes}</p> },
                  ].map(({ label, content }, idx, arr) => (
                    <div key={label} className={`flex items-start gap-4 py-4 ${idx < arr.length - 1 ? "border-b border-border" : ""}`}>
                      <span className="text-xs tracking-wider text-muted-foreground shrink-0 w-16 pt-0.5">{label}</span>
                      <div className="flex-1">{content}</div>
                    </div>
                  ))}
                </div>

                {/* ─ Google Map ─ */}
                <div data-reveal data-reveal-delay="0.1">
                  <p className="text-xs tracking-[0.3em] uppercase text-primary mb-4">Map</p>
                  <div className="overflow-hidden border border-primary/20 mb-4">
                    <iframe
                      src={access.mapEmbedSrc}
                      width="100%" height="360"
                      style={{ border: 0, display: "block" }}
                      allowFullScreen loading="eager"
                      referrerPolicy="no-referrer-when-downgrade"
                      title="HAIRHOLIC の地図"
                    />
                  </div>
                  <a
                    href={access.mapLink}
                    target="_blank" rel="noopener noreferrer"
                    className="text-primary text-xs no-underline tracking-[0.15em] uppercase border-b border-primary/40 pb-px"
                  >
                    Google Maps で開く →
                  </a>
                </div>

              </div>
            </div>
          </section>

        </div>

      </main>

      {/* ─── RESERVATION ─────────────────────────────── */}
      <section
        id="reservation"
        className="relative py-32 md:py-44 flex items-center justify-center overflow-hidden"
        style={{
          background: "oklch(0.10 0.005 60)",
          borderTop: "1px solid oklch(0.22 0.005 60)",
          borderBottom: "1px solid oklch(0.22 0.005 60)",
        }}
      >

        <div className="relative text-center px-6 max-w-2xl mx-auto w-full">
          {/* ラベル */}
          <span
            className="block mb-6 text-xs tracking-[0.5em] uppercase"
            style={{ color: "oklch(0.78 0.12 75)" }}
            data-reveal
          >
            Reservation
          </span>

          {/* 装飾ライン（上） */}
          <div
            className="reservation-line-top h-px bg-primary/40 mx-auto my-5"
            style={{ width: "4rem", transform: "scaleX(0)", transformOrigin: "center" }}
          />

          {/* 見出し */}
          <h2
            className="font-serif font-light text-foreground m-0 mb-4"
            style={{ fontSize: "clamp(3rem, 8vw, 5.5rem)", letterSpacing: "0.08em", lineHeight: 1.05 }}
            data-reveal data-reveal-delay="0.1"
          >
            ご予約
          </h2>

          {/* 装飾ライン（下） */}
          <div
            className="reservation-line-bottom h-px bg-primary/40 mx-auto mb-5"
            style={{ width: "4rem", transform: "scaleX(0)", transformOrigin: "center" }}
          />

          {/* 説明 */}
          <p
            className="text-sm md:text-base leading-relaxed mb-10 mx-auto"
            style={{ color: "rgba(200,200,200,0.65)", maxWidth: "440px", letterSpacing: "0.04em" }}
            data-reveal data-reveal-delay="0.2"
          >
            お電話またはオンラインにて承っております。<br />
            ご不明な点もお気軽にご相談ください。
          </p>

          {/* ボタン */}
          <div
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
            data-reveal data-reveal-delay="0.28"
          >
            {/* 電話 */}
            <a
              href={`tel:${access.tel}`}
              className="reserve-cta inline-flex items-center gap-3 no-underline font-sans font-medium tracking-[0.22em] uppercase transition-colors duration-300 hover:bg-primary/10"
              style={{
                fontSize: "0.72rem",
                padding: "14px 32px",
                border: "1px solid oklch(0.78 0.12 75 / 0.6)",
                color: "oklch(0.78 0.12 75)",
                minWidth: "220px",
                justifyContent: "center",
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.09 9.74a19.79 19.79 0 01-3.07-8.67A2 2 0 012 1h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.09 8.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z" />
              </svg>
              電話で予約する
            </a>

            {/* オンライン */}
            <a
              href="https://beauty.hotpepper.jp/slnH000629108/"
              target="_blank"
              rel="noopener noreferrer"
              className="reserve-cta inline-flex items-center gap-3 no-underline font-sans font-medium tracking-[0.22em] uppercase transition-colors duration-300 hover:brightness-110"
              style={{
                fontSize: "0.72rem",
                padding: "14px 32px",
                background: "oklch(0.78 0.12 75)",
                color: "oklch(0.13 0.005 60)",
                minWidth: "220px",
                justifyContent: "center",
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              オンライン予約
            </a>
          </div>

          {/* TEL 表示 */}
          {access.tel && (
            <p
              className="mt-10"
              style={{ color: "rgba(200,200,200,0.38)", fontSize: "0.7rem", letterSpacing: "0.2em" }}
              data-reveal data-reveal-delay="0.38"
            >
              TEL&ensp;
              <a
                href={`tel:${access.tel}`}
                className="no-underline transition-colors duration-200 hover:text-primary"
                style={{ color: "rgba(200,200,200,0.55)", letterSpacing: "0.12em" }}
              >
                {access.tel}
              </a>
            </p>
          )}
        </div>
      </section>

      {/* ─── FloatingReserveButton ───────────────────── */}
      <FloatingReserveButton onReserve={() => smoothScrollTo("reservation")} />

      {/* ─── トップへ戻るボタン ───────────────────────── */}
      <button
        ref={backToTopRef}
        onClick={() => smoothScrollTo("hero")}
        aria-label="トップへ戻る"
        className="fixed bottom-20 right-6 z-900 w-11 h-11 flex items-center justify-center border border-primary/50 bg-background/85 backdrop-blur-sm cursor-pointer transition-colors duration-200 hover:bg-primary/15 hover:border-primary"
        style={{ opacity: 0, pointerEvents: "none" }}
      >
        {/* スクロールプログレスリング */}
        <svg className="back-to-top-progress absolute inset-0 w-full h-full -rotate-90 pointer-events-none" viewBox="0 0 44 44">
          <circle cx="22" cy="22" r="19" fill="none" stroke="oklch(0.78 0.12 75)" strokeWidth="1.5" strokeDasharray="119.38" strokeDashoffset="119.38" />
        </svg>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="relative z-10">
          <path d="M12 19V5M12 5L5 12M12 5L19 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-primary" />
        </svg>
      </button>

      {/* ─── FOOTER ─────────────────────────────────── */}
      <footer className="bg-background border-t border-border py-16 px-[5%]">
        <div className="max-w-6xl mx-auto flex flex-col items-center gap-8">

          {/* ── ロゴ ── */}
          <a
            href="/"
            onClick={(e) => { e.preventDefault(); smoothScrollTo("hero"); }}
            className="font-serif text-foreground no-underline cursor-pointer"
            style={{ fontSize: "clamp(2rem, 6vw, 3.2rem)", fontWeight: 300, letterSpacing: "0.18em" }}
          >
            HAIRHOLIC
          </a>

          {/* ── Instagram アイコン ── */}
          <a
            href="https://www.instagram.com/hairholic_nagasaki"
            target="_blank"
            rel="noopener noreferrer"
            className="text-muted-foreground hover:text-primary transition-colors duration-200"
            aria-label="Instagram"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
            </svg>
          </a>

          {/* ── ナビリンク ── */}
          <ul className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 list-none m-0 p-0">
            {navSections.map(({ id, en }) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  onClick={(e) => { e.preventDefault(); smoothScrollTo(id); }}
                  className="text-muted-foreground hover:text-primary transition-colors duration-200 no-underline font-sans"
                  style={{ fontSize: "0.65rem", letterSpacing: "0.3em", textTransform: "uppercase" }}
                >
                  {en}
                </a>
              </li>
            ))}
          </ul>

          {/* ── コピーライト ── */}
          <p className="text-xs text-muted-foreground/40 tracking-[0.08em] m-0">
            © {new Date().getFullYear()} HAIRHOLIC. All rights reserved.
          </p>

        </div>
      </footer>
    </>
  );
}
