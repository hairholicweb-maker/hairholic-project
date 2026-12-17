import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";

export function useMenuAnimation(openKey: string | null, scrollToRow: (row: Element) => void) {
  const list = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!list.current) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timeline = gsap.timeline({ defaults: { ease: "power3.out" } });
    const rows = list.current.querySelectorAll<HTMLElement>("[data-menu-row]");

    rows.forEach(row => {
      const panel = row.querySelector<HTMLElement>("[data-menu-panel]")!;
      const icon = row.querySelector("svg")!;
      const stroke = icon.lastElementChild!;
      const light = row.querySelector("[data-menu-light]")!;
      const items = panel.querySelectorAll("[data-menu-item]");
      const open = row.dataset.menuRow === openKey;
      if (!open && !panel.hasAttribute("data-active")) return;

      if (!open) {
        timeline.set(light, { clearProps: "opacity,transform" }, 0)
          .to(icon, { rotation: 0, duration: 0.3 }, 0)
          .to(stroke, { scaleY: 1, duration: 0.25 }, 0)
          .to(panel, { opacity: 0, duration: 0.16 }, 0.08)
          .to(panel, {
            height: 0, duration: 0.3, ease: "power2.inOut", clearProps: "height,opacity",
            onComplete: () => panel.removeAttribute("data-active"),
          }, 0);
        if (items.length) timeline.to(items, {
          y: -8, opacity: 0, duration: 0.15, stagger: { from: "end", amount: 0.08 },
        }, 0);
        return;
      }

      panel.setAttribute("data-active", "");
      if (items.length) gsap.set(items, { clearProps: "opacity,transform" });
      timeline.fromTo(light, { xPercent: -100, opacity: 1 }, {
        xPercent: 400, duration: 0.65, ease: "power2.inOut",
      }, 0)
        .to(icon, { rotation: 180, duration: 0.5 }, 0.1)
        .to(stroke, { scaleY: 0, duration: 0.32 }, 0.1)
        .set(panel, { opacity: 1 }, 0)
        .to(panel, { height: "auto", duration: 0.56, ease: "power3.inOut" }, 0.2);

      // 上のパネルが閉じた時点で移動先を測る。
      timeline.call(() => scrollToRow(row), [], 0.31);

      items.forEach((item, i) => {
        const start = 0.4 + i * Math.min(0.065, 0.32 / items.length);
        const comment = item.querySelector("[data-comment]");
        timeline.fromTo(item.querySelector("[data-title]")!, { y: 14, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.42 }, start)
          .fromTo(item.querySelector("[data-price]")!, { x: 16, opacity: 0 },
            { x: 0, opacity: 1, duration: 0.42 }, start + 0.1);
        if (comment) timeline.fromTo(comment, { opacity: 0 }, { opacity: 1, duration: 0.44 }, start + 0.2);
      });
    });

    if (reduced) timeline.progress(1);
    return () => { timeline.kill(); };
  }, [openKey, scrollToRow]);

  return list;
}
