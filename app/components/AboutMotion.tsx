"use client";

import { useLayoutEffect, useRef } from "react";
import type { AboutContent } from "../types";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

export default function AboutMotion({ about, title }: { about: AboutContent; title: string }) {
  const root = useRef<HTMLElement>(null);
  const imageSrc = about.image?.url ? `${about.image.url}?w=1200&q=85` : "https://images.unsplash.com/photo-1599351507-9efdc63de3b5?w=800&h=600&fit=crop";

  useLayoutEffect(() => {
    const section = root.current!;
    const heading = section.querySelector("h2")!;
    const frame = section.querySelector("figure")!;
    const photo = frame.querySelector("img")!;
    const rule = section.querySelector("[data-rule]")!;
    const body = section.querySelector<HTMLElement>("[data-copy]")!;
    gsap.registerPlugin(ScrollTrigger, SplitText);
    const media = gsap.matchMedia();

    media.add("(prefers-reduced-motion: no-preference)", () => {
      const headline = SplitText.create(heading, { type: "chars", tag: "span" });
      const intro = gsap.timeline({
        scrollTrigger: { trigger: heading, start: "top 88%", toggleActions: "play none none reset" },
        defaults: { ease: "power3.out" },
      });
      intro.from(rule, { scaleX: 0, transformOrigin: "left", duration: 0.7 })
        .from(headline.chars, {
          yPercent: 14, opacity: 0, duration: 0.75,
          stagger: { amount: 0.32, from: "start" },
        }, 0.25);

      // 写真の上端から30%が画面に入ったら、スクロールを止めても最後まで開く。
      const reveal = gsap.timeline({
        paused: true,
        defaults: { ease: "power3.out" },
      });
      reveal.fromTo(frame, { clipPath: "inset(0% 0% 100% 0%)" },
        { clipPath: "inset(0% 0% 0% 0%)", duration: 0.95, ease: "power3.inOut" })
        .fromTo(photo, { yPercent: -3 }, { yPercent: 0, duration: 1.2 }, 0);

      ScrollTrigger.create({
        trigger: frame,
        start: "30% bottom",
        end: "bottom top",
        animation: reveal,
        toggleActions: "play none play none",
      });
      // 逆スクロール中に写真が見えている間は閉じない。
      ScrollTrigger.create({
        trigger: frame,
        start: "top bottom",
        onLeaveBack: () => reveal.pause(0),
      });

      // 改行と文字位置を保ち、段落ごとに左から右へ明度を変える。
      if (CSS.supports("mask-image", "linear-gradient(black, transparent)")) {
        body.querySelectorAll("p").forEach((paragraph, index) => {
          gsap.fromTo(paragraph, {
            maskImage: "linear-gradient(90deg, black 40%, rgba(0,0,0,0.72) 60%)",
            maskSize: "250% 100%",
            maskPosition: "100% 0%",
          }, {
            maskPosition: "0% 0%",
            duration: 1.15,
            delay: 0.15 + Math.min(index, 3) * 0.12,
            ease: "power2.inOut",
            scrollTrigger: { trigger: paragraph, start: "top 88%", toggleActions: "play none none reset" },
          });
        });
      }

      // 触れた文字から両側へ小さな波を送る。
      let wave: gsap.core.Timeline | undefined;
      const ripple = (event: PointerEvent) => {
        if (intro.progress() < 1 || wave?.isActive()) return;
        const chars = headline.chars;
        const origin = chars.findIndex(char => char.contains(event.target as Node));
        if (origin < 0) return;
        wave = gsap.timeline()
          .to(chars, {
            y: -5, color: "oklch(0.78 0.12 75)", duration: 0.22, ease: "power2.out",
            stagger: { from: origin, amount: 0.28, repeat: 1, yoyo: true },
          })
          .to(photo, { scale: 1.015, duration: 0.4, repeat: 1, yoyo: true, ease: "sine.inOut" }, 0);
      };
      heading.addEventListener("pointerover", ripple);
      heading.addEventListener("pointerdown", ripple);
      return () => {
        heading.removeEventListener("pointerover", ripple);
        heading.removeEventListener("pointerdown", ripple);
        wave?.revert();
        headline.revert();
      };
    });
    return () => media.revert();
  }, [about.content, imageSrc, title]);

  return (
    <section ref={root} id="about" aria-labelledby="about-title" className="bg-background py-20 md:py-28 lg:py-36">
      <div className="mx-auto grid max-w-6xl gap-y-7 px-6 md:grid-cols-2 md:gap-x-10 md:gap-y-8 lg:gap-x-20">
        <div className="md:col-start-2 md:self-end">
          <div className="flex items-center gap-4 text-xs uppercase tracking-[0.4em] text-primary">
            About
            <span data-rule aria-hidden="true" className="h-px w-16 bg-primary/70" />
          </div>
          <h2 key={title} id="about-title" className="mt-4 overflow-hidden font-serif text-[clamp(1.5rem,3vw,2.25rem)] font-light leading-[1.6] tracking-[0.06em] text-balance text-foreground">
            {title || "HAIRHOLIC"}
          </h2>
        </div>

        <figure className="w-full aspect-[3/2] overflow-hidden bg-secondary md:col-start-1 md:row-start-1 md:row-span-2 md:aspect-[4/5] md:self-center">
          <div className="size-full scale-[1.10]">
            <img key={imageSrc} src={imageSrc} alt="HAIRHOLICの店内" className="block size-full object-cover object-center" />
          </div>
        </figure>

        <div key={about.content} data-copy className="space-y-5 text-[0.9375rem] leading-[2] tracking-[0.035em] text-foreground/80 md:col-start-2 md:self-start lg:text-base">
          {about.content.trim().split(/\r?\n\s*\r?\n/).filter(Boolean).map((paragraph, index) => (
            <p key={index} className="whitespace-pre-line text-pretty">{paragraph}</p>
          ))}
        </div>
      </div>
    </section>
  );
}
