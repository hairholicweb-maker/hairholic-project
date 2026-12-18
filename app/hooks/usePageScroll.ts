import { useCallback, useEffect, useRef, type RefObject } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function usePageScroll(header: RefObject<HTMLElement | null>) {
  const engine = useRef<Lenis | null>(null);

  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let dispose: (() => void) | undefined;

    const configure = () => {
      dispose?.();
      dispose = undefined;
      if (motion.matches) return;

      const touch = matchMedia("(pointer: coarse)").matches;
      let gesture: "vertical" | "horizontal" | "pinch" | undefined;
      const lenis = new Lenis({
        lerp: 0.14,
        // スマホの慣性と減速はブラウザに任せる。
        syncTouch: !touch,
        touchMultiplier: 1,
        touchInertiaExponent: 1.35,
        syncTouchLerp: 0.12,
        prevent: node => node.tagName === "DIALOG",
        virtualScroll: ({ event, deltaX, deltaY }) => {
          if (event.defaultPrevented) return false;
          if (!("touches" in event)) return Math.abs(deltaY) >= Math.abs(deltaX);
          // 横スワイプとピンチ操作を途中で縦スクロールに切り替えない。
          if (event.type === "touchstart") gesture = undefined;
          if (event.touches.length > 1 || (window.visualViewport?.scale ?? 1) > 1) gesture = "pinch";
          if (!gesture && event.type === "touchmove") {
            gesture = Math.abs(deltaX) > Math.abs(deltaY) ? "horizontal" : "vertical";
          }
          return !gesture || gesture === "vertical";
        },
      });
      engine.current = lenis;

      // メニューと写真ビューアーのスクロールロックに同期する。
      const syncLock = () => {
        if (document.querySelector("dialog[open]")) lenis.stop();
        else if (lenis.isStopped) {
          // 固定されていた body を戻した直後はスクロール可能な高さを再計測する。
          lenis.resize();
          lenis.start();
        }
      };
      const observer = new MutationObserver(syncLock);
      for (const element of [document.body, document.documentElement]) {
        observer.observe(element, { attributes: true, attributeFilter: ["style"] });
      }
      syncLock();

      const tick = (time: number) => lenis.raf(time * 1000);
      // 通常のタッチスクロールは ScrollTrigger 自身のリスナーで更新される。
      if (!touch) lenis.on("scroll", () => ScrollTrigger.update());
      gsap.ticker.add(tick);
      dispose = () => {
        observer.disconnect();
        gsap.ticker.remove(tick);
        lenis.destroy();
        engine.current = null;
      };
    };

    configure();
    motion.addEventListener("change", configure);
    return () => {
      motion.removeEventListener("change", configure);
      dispose?.();
    };
  }, []);

  return useCallback((destination: string | Element) => {
    const target = typeof destination === "string" ? document.getElementById(destination) : destination;
    if (!target) return;
    const offset = header.current?.offsetHeight ?? 64;
    const top = target.id === "hero" ? 0 : Math.max(0, window.scrollY + target.getBoundingClientRect().top - offset);
    const lenis = engine.current;
    if (!lenis) {
      window.scrollTo({ top, behavior: "instant" });
      return;
    }
    const distance = Math.abs(top - window.scrollY);
    const touch = matchMedia("(pointer: coarse)").matches;
    lenis.scrollTo(top, {
      duration: touch
        ? Math.min(0.82, 0.24 + Math.sqrt(distance) * 0.011)
        : Math.min(1.12, 0.32 + Math.sqrt(distance) * 0.014),
      easing: touch ? t => 1 - (1 - t) ** 3 : t => 1 - (1 - t) ** 4,
    });
  }, [header]);
}
