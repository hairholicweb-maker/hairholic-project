"use client";

import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import styles from "./MobileMenu.module.css";

type Props = {
  sections: { id: string; en: string; label: string }[];
  onClose: (id?: string) => void;
};

export default function MobileMenu({ sections, onClose }: Props) {
  const modal = useRef<HTMLDialogElement>(null);
  const closeTimer = useRef<number | null>(null);
  const intro = useRef<gsap.core.Timeline | null>(null);
  const finish = useRef(onClose);
  useLayoutEffect(() => { finish.current = onClose; });

  function close(id?: string) {
    if (closeTimer.current !== null) return;
    intro.current?.pause();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finish.current(id);
      return;
    }
    const complete = () => {
      if (closeTimer.current === null) return;
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
      finish.current(id);
    };
    // 描画フレームが止まったときもページのスクロールロックを解除する。
    closeTimer.current = window.setTimeout(complete, 500);
    gsap.to(modal.current, {
      clipPath: "inset(0% 0% 100% 0%)", duration: 0.36, ease: "power3.inOut",
      onComplete: complete,
    });
  }

  useLayoutEffect(() => {
    const dialog = modal.current!;
    const body = document.body;
    const y = window.scrollY;
    const { position, width, top, overflow } = body.style;
    Object.assign(body.style, { position: "fixed", width: "100%", top: -y + "px", overflow: "hidden" });
    dialog.showModal();
    const desktop = matchMedia("(min-width: 64rem)");
    const resize = () => { if (desktop.matches) finish.current(); };
    desktop.addEventListener("change", resize);
    const ctx = gsap.context(() => {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      intro.current = tl;
      tl.fromTo(dialog, { clipPath: "inset(0% 0% 100% 0%)" },
        { clipPath: "inset(0% 0% 0% 0%)", duration: 0.54, ease: "power3.inOut", clearProps: "clipPath" })
        .from("[data-cross]", { rotation: -45, duration: 0.45 }, 0.06)
        .from("[data-rule]", { scaleX: 0, transformOrigin: "left", duration: 0.55, stagger: 0.055 }, 0.2)
        .from("[data-letter]", { yPercent: 105, rotation: 5, duration: 0.51, stagger: { amount: 0.41 } }, 0.23)
        .from("[data-reserve]", { opacity: 0, y: 8, duration: 0.42 }, 0.52);
      const captions = dialog.querySelectorAll("[data-caption]");
      if (captions.length) tl.from(captions, { opacity: 0, x: -6, duration: 0.42, stagger: 0.05 }, 0.35);
    }, dialog);

    return () => {
      if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
      desktop.removeEventListener("change", resize);
      gsap.killTweensOf(dialog);
      ctx.revert();
      dialog.close();
      Object.assign(body.style, { position, width, top, overflow });
      window.scrollTo({ top: y, behavior: "instant" });
    };
  }, []);

  return (
    <dialog ref={modal} aria-label="サイトメニュー" className={styles.modal}
      onCancel={e => { e.preventDefault(); close(); }}>
      <div className={styles.bar}>
        <span className="font-serif text-2xl tracking-[0.12em]">HAIRHOLIC</span>
        <button type="button" onClick={() => close()} aria-label="メニューを閉じる" className="grid size-11 cursor-pointer place-items-center">
          <svg data-cross aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" stroke="currentColor">
            <path d="M4 4L20 20M20 4L4 20" />
          </svg>
        </button>
      </div>
      <nav aria-label="サイト内リンク" className={styles.scroll}>
        <div className={styles.inner}>
          <ul>
            {sections.map(({ id, en, label }) => (
              <li key={id}>
                <div data-rule className="h-px bg-primary/25" />
                <a href={`#${id}`} onClick={e => { e.preventDefault(); close(id); }}
                  className={styles.link} aria-label={label ? en + " " + label : en}>
                  <span className={styles.word} aria-hidden="true">
                    {Array.from(en).map((letter, j) => <span key={j} data-letter>{letter}</span>)}
                  </span>
                  {label && label !== en && <span data-caption className={styles.label}>{label}</span>}
                </a>
              </li>
            ))}
          </ul>
          <div data-rule className="h-px bg-primary/25" />
          <a data-reserve className={styles.reserve} href="#reservation" onClick={e => { e.preventDefault(); close("reservation"); }}>
            ご予約はこちら <span aria-hidden="true">↗</span>
          </a>
        </div>
      </nav>
    </dialog>
  );
}
