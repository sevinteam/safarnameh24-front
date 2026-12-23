import Link from 'next/link';
import {
  BackendCitySeoResponse,
  SitemapHotelItem,
} from '@/lib/seo';
import { CitySeoMeta, POPULAR_IRANIAN_CITIES } from '@/lib/seo-cities';

type CityLinkItem = {
  slug: string;
  name: string;
  province?: string;
  hotels_number?: number;
  link?: string;
};

type Props = {
  cityName?: string;
  citySlug?: string;
  seoMeta?: CitySeoMeta;
  backendSeo?: BackendCitySeoResponse | null;
  hotels?: SitemapHotelItem[];
  cities?: CityLinkItem[];
};

type NormalizedHotelLink = {
  key: string;
  href: string;
  label: string;
  stars?: number;
};

type NormalizedTag = {
  title: string;
  href?: string;
};

function sanitizeInternalOrExternalHref(raw?: string): string | undefined {
  if (!raw || typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('/')) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `/${trimmed.replace(/^\/+/, '')}`;
}

export function CitySeoDirectory({
  cityName,
  citySlug,
  seoMeta,
  backendSeo,
  hotels = [],
  cities = POPULAR_IRANIAN_CITIES,
}: Props) {
  const introTitle =
    backendSeo?.intro_title?.trim() ||
    (cityName
      ? `راهنمای رزرو آنلاین هتل در ${cityName}`
      : 'رزرو آنلاین هتل در شهرهای ایران با بهترین قیمت');

  const introDescription =
    backendSeo?.intro_description?.trim() ||
    seoMeta?.description ||
    (cityName
      ? `در سفرنامه ۲۴  می‌توانید لیست کامل هتل‌ها و اقامتگاه‌های ${cityName} را با قیمت به‌روز، عکس اتاق‌ها، امکانات و نظرات مسافران بررسی و مقایسه کنید و اقامت خود را در ${cityName} با تخفیف ویژه و صدور آنی واچر رزرو نمایید.`
      : 'سفرنامه ۲۴  امکان مقایسه قیمت و رزرو آنلاین هتل‌های لوکس و اقتصادی در تهران، مشهد، شیراز، اصفهان، کیش، تبریز، قشم و سایر شهرهای ایران را با پشتیبانی ۲۴ ساعته و تضمین بهترین قیمت فراهم کرده است.');

  const highlights: string[] = Array.isArray(backendSeo?.highlights) && backendSeo.highlights.length > 0
    ? backendSeo.highlights
        .map((h) => (typeof h === 'string' ? h : h?.title || ''))
        .filter(Boolean)
    : seoMeta?.highlights ?? [];

  // If backend defines featured_hotels, render ONLY those exact curated items & links
  const backendFeatured = Array.isArray(backendSeo?.featured_hotels)
    ? backendSeo.featured_hotels
    : [];

  const featuredHotels: NormalizedHotelLink[] =
    backendFeatured.length > 0
      ? backendFeatured
          .map((item, idx): NormalizedHotelLink | null => {
            const targetCitySlug =
              item.city_slug || item.city?.slug || citySlug || 'tehran';
            const targetCityName =
              item.city_name || item.city?.name || cityName || '';
            const href =
              sanitizeInternalOrExternalHref(item.link || item.url) ||
              (item.slug
                ? `/hotel/${encodeURIComponent(targetCitySlug)}/${encodeURIComponent(item.slug)}`
                : undefined);
            const label =
              item.title?.trim() ||
              (item.name
                ? `رزرو هتل ${item.name}${targetCityName ? ` در ${targetCityName}` : ''}`
                : '');
            if (!href || !label) return null;
            return {
              key: `${item.slug || idx}-${href}`,
              href,
              label,
              stars: item.stars,
            };
          })
          .filter((x): x is NormalizedHotelLink => Boolean(x))
      : hotels.slice(0, 24).map((hotel) => {
          const targetCitySlug = hotel.city?.slug || citySlug || 'tehran';
          const targetCityName = hotel.city?.name || cityName || '';
          return {
            key: `${targetCitySlug}-${hotel.slug}`,
            href: `/hotel/${encodeURIComponent(targetCitySlug)}/${encodeURIComponent(hotel.slug)}`,
            label: `رزرو هتل ${hotel.name}${targetCityName ? ` در ${targetCityName}` : ''}`,
            stars: hotel.stars,
          };
        });

  const tags: NormalizedTag[] = Array.isArray(backendSeo?.tags)
    ? backendSeo.tags
        .map((t): NormalizedTag | null => {
          if (typeof t === 'string') {
            const clean = t.trim();
            return clean ? { title: clean } : null;
          }
          const title = (t?.title || t?.name || '').trim();
          if (!title) return null;
          const href = sanitizeInternalOrExternalHref(
            t?.link || t?.url || (t?.slug ? `/hotel/${encodeURIComponent(t.slug)}` : undefined),
          );
          return { title, href };
        })
        .filter((x): x is NormalizedTag => Boolean(x))
    : [];

  const faqs =
    Array.isArray(backendSeo?.faqs) && backendSeo.faqs.length > 0
      ? backendSeo.faqs.filter((f) => Boolean(f?.question && f?.answer))
      : seoMeta?.faqs ?? [];

  const uniqueCities: CityLinkItem[] =
    Array.isArray(backendSeo?.quick_cities) && backendSeo.quick_cities.length > 0
      ? backendSeo.quick_cities
      : cities.slice(0, 20);

  return (
    <section className="sr-only mt-8 space-y-6 rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-light lg:p-8">
      {/* City SEO Intro & Highlights */}
      <div className="space-y-3">
        <h2 className="text-base font-extrabold text-zinc-900 lg:text-lg">
          {introTitle}
        </h2>
        <p className="text-xs leading-7 font-medium text-zinc-600 text-justify lg:text-sm lg:leading-8">
          {introDescription}
        </p>

        {highlights.length > 0 && (
          <ul className="grid gap-2 pt-2 text-xs font-semibold text-zinc-700 lg:grid-cols-3">
            {highlights.map((item, idx) => (
              <li
                key={idx}
                className="rounded-xl bg-zinc-50 px-3.5 py-2.5 border border-zinc-100"
              >
                {item}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Backend-Managed SEO Tags */}
      {tags.length > 0 && (
        <div className="space-y-3 border-t border-zinc-100 pt-5">
          <h3 className="text-sm font-extrabold text-zinc-900">
            برچسب‌های مرتبط {cityName ? `هتل‌های ${cityName}` : ''}
          </h3>
          <div className="flex flex-wrap gap-2">
            {tags.map((tag, idx) =>
              tag.href ? (
                <Link
                  key={`${tag.title}-${idx}`}
                  href={tag.href}
                  className="rounded-lg border border-zinc-200/80 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 transition-colors hover:border-cs-blue/40 hover:bg-cs-blue/5 hover:text-cs-blue"
                >
                  {tag.title}
                </Link>
              ) : (
                <span
                  key={`${tag.title}-${idx}`}
                  className="rounded-lg border border-zinc-200/80 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700"
                >
                  {tag.title}
                </span>
              ),
            )}
          </div>
        </div>
      )}

      {/* Featured Hotels (Controlled by backend if provided, otherwise auto-indexed) */}
      {featuredHotels.length > 0 && (
        <div className="space-y-3 border-t border-zinc-100 pt-5">
          <h3 className="text-sm font-extrabold text-zinc-900">
            {cityName
              ? `برترین هتل‌های قابل رزرو در ${cityName}`
              : 'برترین هتل‌های پیشنهادی ایران'}
          </h3>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {featuredHotels.map((hotel) => (
              <Link
                key={hotel.key}
                href={hotel.href}
                className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200/70 bg-zinc-50/70 px-3.5 py-2.5 text-xs font-bold text-zinc-800 transition-colors hover:border-cs-blue/40 hover:bg-cs-blue/5 hover:text-cs-blue"
              >
                <span className="truncate">{hotel.label}</span>
                {Number(hotel.stars) > 0 && (
                  <span className="shrink-0 text-[11px] font-semibold text-zinc-500">
                    {hotel.stars} ستاره
                  </span>
                )}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* FAQs Section */}
      {faqs.length > 0 && (
        <div className="space-y-3 border-t border-zinc-100 pt-5">
          <h3 className="text-sm font-extrabold text-zinc-900">
            سوالات متداول رزرو هتل {cityName ? `در ${cityName}` : ''}
          </h3>
          <div className="grid gap-3 lg:grid-cols-2">
            {faqs.map((faq, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-zinc-200/70 bg-zinc-50/60 p-4 space-y-1.5"
              >
                <h4 className="text-xs font-extrabold text-zinc-900">
                  {faq.question}
                </h4>
                <p className="text-xs leading-6 font-medium text-zinc-600 text-justify">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Popular Cities Quick Navigation */}
      {uniqueCities.length > 0 && (
        <div className="space-y-3 border-t border-zinc-100 pt-5">
          <h3 className="text-sm font-extrabold text-zinc-900">
            رزرو هتل در شهرهای پرطرفدار ایران
          </h3>
          <div className="flex flex-wrap gap-2">
            {uniqueCities.map((c) => {
              const isCurrent =
                citySlug && c.slug.toLowerCase() === citySlug.toLowerCase();
              const href =
                sanitizeInternalOrExternalHref(c.link) ||
                `/hotel/${encodeURIComponent(c.slug)}`;
              return (
                <Link
                  key={c.slug}
                  href={href}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                    isCurrent
                      ? 'bg-cs-blue text-white'
                      : 'bg-zinc-100 text-zinc-700 hover:bg-cs-blue/10 hover:text-cs-blue'
                  }`}
                >
                  رزرو هتل {c.name}
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
