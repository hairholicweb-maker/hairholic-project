import { useLayoutEffect, useRef } from "react";
import DOMPurify from "dompurify";
import type { Notice } from "../hooks/useNews";
import styles from "./NewsBody.module.css";

export default function NewsBody({ item }: { item: Notice }) {
  const root = useRef<HTMLDivElement>(null);
  const { richBody, body } = item;

  useLayoutEffect(() => {
    const container = root.current!;
    if (!richBody?.trim()) {
      container.textContent = body ?? "";
      return;
    }
    const content = DOMPurify.sanitize(richBody, {
      RETURN_DOM_FRAGMENT: true,
      ALLOWED_TAGS: [
        "p", "br", "h1", "h2", "h3", "h4", "h5", "h6", "strong", "b", "em", "i",
        "span", "u", "s", "del", "mark", "a", "ul", "ol", "li", "blockquote", "hr",
        "figure", "figcaption", "img", "table", "thead", "tbody", "tr", "td", "th", "pre", "code",
      ],
      ALLOWED_ATTR: ["href", "target", "rel", "src", "alt", "width", "height", "colspan", "rowspan", "style", "start"],
      ALLOW_DATA_ATTR: false,
      ALLOW_ARIA_ATTR: false,
    }) ?? document.createDocumentFragment();

    // 本文の書式だけを残し、モーダルの位置やサイズを変更するCSSは除く。
    for (const element of content.querySelectorAll<HTMLElement>("[style]")) {
      const { color, backgroundColor, textAlign, fontSize } = element.style;
      element.removeAttribute("style");
      if (color && !color.includes("var(")) element.style.color = color;
      if (backgroundColor && !backgroundColor.includes("var(")) element.style.backgroundColor = backgroundColor;
      if (["left", "center", "right", "justify"].includes(textAlign)) element.style.textAlign = textAlign;
      if (/^[0-9.]+%$/.test(fontSize)) element.style.fontSize = fontSize;
    }
    for (const link of content.querySelectorAll("a")) {
      if (!["https:", "http:", "tel:", "mailto:"].includes(link.protocol)) link.removeAttribute("href");
      if (link.target === "_blank") link.relList.add("noopener", "noreferrer");
      else link.removeAttribute("target");
    }
    for (const image of content.querySelectorAll("img")) {
      if (!image.src.startsWith("https://")) image.remove();
      else image.loading = "lazy";
    }
    if (content.textContent?.trim() || content.querySelector("img,hr")) container.replaceChildren(content);
    else container.textContent = body ?? "";
  }, [richBody, body]);

  return <div ref={root} className={styles.body} />;
}
