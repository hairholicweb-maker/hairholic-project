import { useState, useEffect } from "react";
import {
  FeaturedCourse, StaffMember, SiteSettings,
  AboutContent, MenuCategoryCMS, AccessInfo,
} from "../types";
import { siteSettingsDefault } from "../data/siteSettingsDefault";
import { aboutDefault } from "../data/aboutDefault";
import { menuCategoriesCMSDefault } from "../data/menuCategoriesCMS";
import { accessDefault } from "../data/accessDefault";
import { staffMembers as staffMembersDefault } from "../data/staffMembers";

const MICROCMS_API_KEY        = process.env.NEXT_PUBLIC_MICROCMS_API_KEY        || "";
const MICROCMS_SERVICE_DOMAIN = process.env.NEXT_PUBLIC_MICROCMS_SERVICE_DOMAIN || "";

function apiUrl(endpoint: string) {
  return `https://${MICROCMS_SERVICE_DOMAIN}.microcms.io/api/v1/${endpoint}`;
}
const headers    = () => ({ "X-MICROCMS-API-KEY": MICROCMS_API_KEY });
const isCmsReady = () => !!(MICROCMS_API_KEY && MICROCMS_SERVICE_DOMAIN);

// ─────────────────────────────────────────────────────────────
// MicroCMS エンドポイント構成
//
// [top-page] オブジェクト型 ─ snake_case フィールド（全セクション統合）
//   hero_image(media)        : ヒーロー背景画像
//   sub_title(media)         : Aboutセクション背景画像
//   about_text(textArea)     : About本文
//   about_title(text)        : セクション見出し1
//   menu_title(text)         : セクション見出し2
//   staff_title(text)        : セクション見出し3
//   gallery_title(text)      : セクション見出し4
//   access_title(text)       : セクション見出し5
//   tel, address, directions, hours, regular_holiday, payment, notes (text)
//   map_embed_src, map_link  (text)
//   staff_list(repeater)     : name, photo(media), role, spacialty?, comment?
//
// [menu] リスト型 ─ メニューカテゴリ
//   categoryKey, categoryTitle, order(number)
//   items: repeater → title, price, comment?, image?(media)
//
// ─────────────────────────────────────────────────────────────

// モジュールレベルキャッシュ（同一エンドポイントへのリクエストを1回に抑える）
let _topPagePromise: Promise<Record<string, unknown>> | null = null;
let _menuPromise:    Promise<any[]>                   | null = null;
let _pickupPromise:  Promise<Record<string, unknown>> | null = null;

function fetchTopPage(): Promise<Record<string, unknown>> {
  if (!_topPagePromise) {
    _topPagePromise = fetch(apiUrl("top-page"), { headers: headers() })
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<Record<string, unknown>>;
      })
      .catch(() => ({}));
  }
  return _topPagePromise;
}

function fetchMenuList(): Promise<any[]> {
  if (!_menuPromise) {
    _menuPromise = fetch(apiUrl("menu?orders=order&limit=100"), { headers: headers() })
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(data => data.contents ?? [])
      .catch(() => []);
  }
  return _menuPromise;
}

// ─── サイト設定 ──────────────────────────────────────────────
// エンドポイント: top-page（snake_case）
export function useSiteSettings() {
  const [settings, setSettings] = useState<SiteSettings>(siteSettingsDefault);

  useEffect(() => {
    if (!isCmsReady()) return;
    fetchTopPage().then(d => {
      setSettings({
        heroSubtitle: siteSettingsDefault.heroSubtitle,
        heroBgImage:  (d.hero_image    as SiteSettings["heroBgImage"]) ?? undefined,
        aboutTitle:   (d.about_title   as string) ?? siteSettingsDefault.aboutTitle,
        menuTitle:    (d.menu_title    as string) ?? siteSettingsDefault.menuTitle,
        staffTitle:   (d.staff_title   as string) ?? siteSettingsDefault.staffTitle,
        galleryTitle: (d.gallery_title as string) ?? siteSettingsDefault.galleryTitle,
        accessTitle:  (d.access_title  as string) ?? siteSettingsDefault.accessTitle,
      });
    });
  }, []);

  return { settings };
}

// ─── Aboutコンテンツ ──────────────────────────────────────────
// エンドポイント: top-page（about_text + sub_title が About背景画像）
export function useAbout() {
  const [about, setAbout] = useState<AboutContent>(aboutDefault);

  useEffect(() => {
    if (!isCmsReady()) return;
    fetchTopPage().then(d => {
      setAbout({
        content: (d.about_text as string)                ?? aboutDefault.content,
        image:   (d.sub_title  as AboutContent["image"]) ?? undefined,
      });
    });
  }, []);

  return { about };
}

// ─── メニューカテゴリー ───────────────────────────────────────
// エンドポイント: menu（リスト型）
// フィールド: categoryKey, categoryTitle, order, items[title, price, comment?, image?]
export function useMenuCategoriesCMS() {
  const [menuCats, setMenuCats] = useState<MenuCategoryCMS[]>(menuCategoriesCMSDefault);

  useEffect(() => {
    if (!isCmsReady()) return;
    fetchMenuList().then(contents => {
      if (contents.length === 0) return;
      const np = (p: string) => p.replace(/[\\\/]/g, "¥");
      const cats: MenuCategoryCMS[] = contents.map((c: any) => ({
        id:            c.id            ?? c.categoryKey ?? "",
        categoryKey:   c.categoryKey   ?? "",
        categoryTitle: c.categoryTitle ?? "",
        order:         c.order         ?? 0,
        items: (c.items ?? []).map((item: any) => ({
          fieldId: item.fieldId ?? item.id ?? undefined,
          title:   item.title   ?? "",
          price:   np(item.price ?? ""),
          comment: item.comment ?? undefined,
          image:   item.image   ?? undefined,
        })),
      }));
      setMenuCats(cats);
    });
  }, []);

  return { menuCats };
}

// ─── pickup API（オブジェクト型 rank1/rank2/rank3 コンテンツ参照） ──
function fetchPickup(): Promise<Record<string, unknown>> {
  if (!_pickupPromise) {
    _pickupPromise = fetch(apiUrl("pickup?depth=2"), { headers: headers() })
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<Record<string, unknown>>;
      })
      .catch(() => ({}));
  }
  return _pickupPromise;
}

export function useFeaturedCourses() {
  const [courses, setCourses] = useState<FeaturedCourse[]>([]);
  const [loading, setLoading] = useState(!isCmsReady());

  useEffect(() => {
    if (!isCmsReady()) { setLoading(false); return; }
    fetchPickup()
      .then(d => {
        const normalizePrice = (p: string) => p.replace(/[\\\/]/g, "¥");
        const toItem = (raw: any): FeaturedCourse | null => {
          if (!raw || !raw.id) return null;
          return {
            id:          raw.id,
            title:       raw.title       ?? "",
            price:       normalizePrice(raw.price ?? ""),
            description: raw.description ?? "",
            image:       typeof raw.image === "string"
                           ? raw.image
                           : raw.image?.url ?? undefined,
          };
        };
        const featured = [d.rank1, d.rank2, d.rank3]
          .map(toItem)
          .filter((course): course is FeaturedCourse => course !== null);

        if (featured.length > 0) setCourses(featured);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return { courses, loading };
}

// ─── スタッフ ────────────────────────────────────────────────
// エンドポイント: top-page（staff_list repeater）
// フィールド: name, photo(media), role, spacialty?(typo in schema), comment?
export function useStaff() {
  const [staff, setStaff] = useState<StaffMember[]>(staffMembersDefault);
  const [loading, setLoading] = useState(!isCmsReady());

  useEffect(() => {
    if (!isCmsReady()) { setLoading(false); return; }
    fetchTopPage()
      .then(d => {
        const list = (d.staff_list as any[]) ?? [];
        if (list.length > 0) {
          const normalized: StaffMember[] = list.map((s: any, i: number) => ({
            id:        s.fieldId   ?? String(i),
            name:      s.name      ?? "",
            role:      s.role      ?? "",
            specialty: s.spacialty ?? s.specialty ?? "",
            comment:   s.comment   ?? undefined,
            photo:     typeof s.photo === "string" ? s.photo : s.photo?.url ?? "",
            order:     s.order     ?? i,
            location:  s.location  ?? undefined,
          }));
          setStaff(normalized);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return { staff, loading };
}

// ─── アクセス情報 ────────────────────────────────────────────
// エンドポイント: top-page（snake_case）
// フィールド: tel, address, directions, hours, regular_holiday,
//             payment, notes, map_embed_src, map_link
export function useAccess() {
  const [access, setAccess] = useState<AccessInfo>(accessDefault);

  useEffect(() => {
    if (!isCmsReady()) return;
    fetchTopPage().then(d => {
      setAccess({
        tel:            (d.tel             as string) ?? accessDefault.tel,
        address:        (d.address         as string) ?? accessDefault.address,
        directions:     (d.directions      as string) ?? accessDefault.directions,
        hours:          (d.hours           as string) ?? accessDefault.hours,
        regularHoliday: (d.regular_holiday as string) ?? accessDefault.regularHoliday,
        payment:        (d.payment         as string) ?? accessDefault.payment,
        notes:          (d.notes           as string) ?? accessDefault.notes,
        mapEmbedSrc:    (d.map_embed_src   as string) ?? accessDefault.mapEmbedSrc,
        mapLink:        (d.map_link        as string) ?? accessDefault.mapLink,
      });
    });
  }, []);

  return { access };
}

export type GalleryImage = { url: string; alt?: string; width?: number; height?: number };

// top-page の複数画像フィールド。管理画面の並び順をそのまま使う。
export function useGallery() {
  const [galleryImages, setImages] = useState<GalleryImage[]>([]);
  useEffect(() => {
    if (!isCmsReady()) return;
    fetchTopPage().then(({ gallery_images }) => {
      if (!Array.isArray(gallery_images)) return;
      setImages(gallery_images.filter(image =>
        typeof image?.url === "string" && image.url.startsWith("https://")
      ));
    });
  }, []);

  function discardImage(url: string) {
    setImages(current => current.filter(image => image.url !== url));
  }

  return { galleryImages, discardImage };
}
