import { useEffect, useState } from "react";

export type Notice = {
  id: string;
  publishedAt: string;
  title: string;
  richBody?: string;
  body?: string;
  category?: string;
  price?: string;
  volume?: string;
  productUrl?: string;
  inStore?: boolean;
  image?: { url: string; alt?: string; width?: number; height?: number };
};

type Result = { contents: Notice[]; totalCount: number };

const domain = process.env.NEXT_PUBLIC_MICROCMS_SERVICE_DOMAIN;
const key = process.env.NEXT_PUBLIC_MICROCMS_API_KEY;

async function request<T>(path: string, signal: AbortSignal): Promise<T> {
  if (!domain || !key) throw new Error("News API is not configured");
  const response = await fetch(`https://${domain}.microcms.io/api/v1/news${path}`, {
    signal, headers: { "X-MICROCMS-API-KEY": key },
  });
  if (!response.ok) throw new Error(`News HTTP ${response.status}`);
  return response.json();
}

function normalize(item: Notice): Notice {
  return { ...item, category: (Array.isArray(item.category) ? item.category[0] : item.category)?.trim() };
}

async function fetchPage(offset: number, summary: boolean, signal: AbortSignal) {
  const params = new URLSearchParams({ orders: "-publishedAt", limit: summary ? "100" : "3", offset: String(offset) });
  if (summary) params.set("fields", "id,title,publishedAt,category");
  const result = await request<Result>("?" + params, signal);
  if (!Array.isArray(result.contents)) throw new Error("News requires a list API");
  const items = result.contents.filter(item => item?.id && item.title && Number.isFinite(Date.parse(item.publishedAt))).map(normalize);
  return { items, total: result.totalCount, received: result.contents.length };
}

export function useNews() {
  const [feed, setFeed] = useState<{ items: Notice[]; preview: boolean; total: number }>({ items: [], preview: false, total: 0 });
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      const dev = process.env.NODE_ENV === "development";
      if (!dev || !new URLSearchParams(location.search).has("previewNews")) {
        try {
          const { items, total } = await fetchPage(0, false, signal);
          if (signal.aborted) return;
          if (total || !dev) {
            setFeed({ items, total, preview: false });
            return;
          }
        } catch {
          if (signal.aborted || !dev) return;
        }
      }
      if (process.env.NODE_ENV === "development") {
        const { samples } = await import("../data/newsPreview");
        if (!signal.aborted) setFeed({ items: samples, total: samples.length, preview: true });
      }
    }
    load();
    return () => controller.abort();
  }, []);
  return feed;
}

// 一覧で必要な項目だけをまとめて取得し、絞り込みとページ移動は端末上で行う。
export function useArchiveIndex({ items, total }: ReturnType<typeof useNews>) {
  const [index, setIndex] = useState(items);
  const [loading, setLoading] = useState(total > items.length);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (total <= items.length) return;
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      const cached = new Map(items.map(item => [item.id, item]));
      const entries = new Map<string, Notice>();
      let offset = 0;
      while (!signal.aborted) {
        const page = await fetchPage(offset, true, signal);
        for (const item of page.items) entries.set(item.id, cached.get(item.id) ?? item);
        offset += page.received;
        if (!page.received || offset >= page.total) break;
      }
      if (!signal.aborted) setIndex([...entries.values()]);
    }
    load().catch(() => {
      if (!signal.aborted) setError(true);
    }).finally(() => {
      if (!signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [items, total, attempt]);
  return { index, loading, error, retry: () => {
    setLoading(true);
    setError(false);
    setAttempt(n => n + 1);
  } };
}

export async function fetchArticle(id: string, signal: AbortSignal) {
  return normalize(await request<Notice>("/" + encodeURIComponent(id), signal));
}
