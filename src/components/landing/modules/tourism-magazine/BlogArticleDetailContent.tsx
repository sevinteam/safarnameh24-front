'use client';

import 'swiper/css';
import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation } from 'swiper/modules';
import type { Swiper as SwiperType } from 'swiper';
import {
  Award,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Tag,
  Volume2,
  VolumeX,
} from 'lucide-react';
import DOMPurify from 'dompurify';
import { generalInstance } from '@/utils/services';
import {
  EngagingBlogItem,
  formatDetailedPersianDateTime,
  mapApiEngagingArticle,
  normalizeBlogImageUrl,
  toPersianDigits,
} from './blogArticlesData';

export type BlogArticleDetailContentProps = {
  articleSlug: string;
  title: string;
  categoryTitle: string;
  categorySlug: string;
  summary: string;
  bodyHtml?: string;
  imageUrl: string;
  tags?: string[];
  galleryImages?: string[];
  videoUrl?: string;
  videoPoster?: string;
  readingSuggestionItem?: {
    title: string;
    slug: string;
  };
  similarArticlesFromApi?: EngagingBlogItem[];
};

type SidebarArticleItem = {
  id: string | number;
  title: string;
  slug: string;
  image: string;
  dateLabel: string;
  categoryTitle: string;
  viewCount: number;
};

type TocSection = {
  id: string;
  title: string;
};

function extractDateOnlyPersian(dateStr: string): string {
  return dateStr.split('|')[0]?.trim() || dateStr;
}

function normalizeRelativeMediaUrls(html: string): string {
  return html.replace(
    /\b(src|poster)=(['"])(\/media\/[^'"]+)\2/gi,
    (_match, attr, quote, path) =>
      `${attr}=${quote}https://cps.zarvantrip.com${path}${quote}`,
  );
}

const HTML_NAMED_ENTITIES: Record<string, string> = {
  nbsp: ' ',
  zwnj: '\u200c',
  zwj: '\u200d',
  lrm: '\u200e',
  rlm: '\u200f',
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  laquo: '«',
  raquo: '»',
  lsaquo: '‹',
  rsaquo: '›',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  copy: '©',
  reg: '®',
  trade: '™',
  middot: '·',
  bull: '•',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  thinsp: ' ',
  ensp: ' ',
  emsp: ' ',
};

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&#x([0-9a-f]+);/gi, (match, hex: string) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : match;
    })
    .replace(/&#(\d+);/g, (match, dec: string) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : match;
    })
    .replace(/&([a-zA-Z]+);/g, (match, name: string) => {
      const mapped = HTML_NAMED_ENTITIES[name.toLowerCase()];
      return mapped !== undefined ? mapped : match;
    });
}

function stripTags(html: string): string {
  let cleaned = html;
  for (let i = 0; i < 2; i += 1) {
    cleaned = decodeHtmlEntities(cleaned.replace(/<[^>]*>/g, ' '));
  }
  cleaned = cleaned
    .replace(/<[^>]*>/g, ' ')
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t\r\n]+/g, ' ')
    .trim();

  // Drop headings that contain only whitespace or invisible format chars (e.g. &nbsp;, &zwnj;)
  const visibleCheck = cleaned.replace(/[\s\u00a0\u200b-\u200f\ufeff]/g, '');
  return visibleCheck.length > 0 ? cleaned : '';
}

const VOID_HTML_TAGS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);

const SPLITTABLE_CLOSING_TAGS = new Set([
  'p',
  'table',
  'ul',
  'ol',
  'blockquote',
  'figure',
  'div',
  'section',
  'pre',
]);

function splitHtmlAtMiddle(html: string): { before: string; after: string } {
  const trimmed = html.trim();
  if (!trimmed) return { before: '', after: '' };

  const totalLen = trimmed.length;
  const tagRegex = /<\/?([a-zA-Z][a-zA-Z0-9]*)\b[^>]*>/g;
  const boundaries: Array<{ index: number; isBeforeHeading: boolean }> = [];
  let depth = 0;
  let match: RegExpExecArray | null;

  while ((match = tagRegex.exec(trimmed)) !== null) {
    const rawTag = match[0];
    const tagName = match[1].toLowerCase();
    const isClosing = rawTag.startsWith('</');
    const isSelfClosing =
      rawTag.endsWith('/>') || VOID_HTML_TAGS.has(tagName);

    if (isSelfClosing) continue;

    if (!isClosing) {
      depth += 1;
    } else {
      depth = Math.max(0, depth - 1);
      if (depth === 0 && SPLITTABLE_CLOSING_TAGS.has(tagName)) {
        const endIndex = match.index + rawTag.length;
        const rest = trimmed.slice(endIndex).trimStart();
        if (rest.length > 0) {
          const isBeforeHeading = /^<h[23]\b/i.test(rest);
          boundaries.push({ index: endIndex, isBeforeHeading });
        }
      }
    }
  }

  if (boundaries.length === 0) {
    return { before: trimmed, after: '' };
  }

  const target = totalLen * 0.5;
  const nearMidHeadings = boundaries.filter(
    (b) =>
      b.isBeforeHeading &&
      b.index >= totalLen * 0.3 &&
      b.index <= totalLen * 0.75,
  );
  const nearMidAny = boundaries.filter(
    (b) => b.index >= totalLen * 0.25 && b.index <= totalLen * 0.78,
  );

  const pool =
    nearMidHeadings.length > 0
      ? nearMidHeadings
      : nearMidAny.length > 0
        ? nearMidAny
        : boundaries;

  let best = pool[0];
  let bestDist = Math.abs(best.index - target);
  for (const candidate of pool) {
    const dist = Math.abs(candidate.index - target);
    if (dist < bestDist) {
      best = candidate;
      bestDist = dist;
    }
  }

  return {
    before: trimmed.slice(0, best.index).trim(),
    after: trimmed.slice(best.index).trim(),
  };
}

function stripInlineSizing(attrs: string, propsToRemove: string[]): string {
  return attrs.replace(
    /\sstyle\s*=\s*(['"])([\s\S]*?)\1/gi,
    (_m, quote: string, css: string) => {
      const kept = css
        .split(';')
        .map((part) => part.trim())
        .filter((part) => {
          if (!part) return false;
          const prop = part.split(':')[0]?.trim().toLowerCase();
          return Boolean(prop) && !propsToRemove.includes(prop);
        });
      return kept.length > 0 ? ` style=${quote}${kept.join('; ')};${quote}` : '';
    },
  );
}

function wrapResponsiveTables(html: string): string {
  return html.replace(/<table\b([^>]*)>([\s\S]*?)<\/table>/gi, (_m, tableAttrs: string, inner: string) => {
    const cleanTableAttrs = stripInlineSizing(tableAttrs, [
      'width',
      'min-width',
      'max-width',
      'height',
      'margin',
      'margin-left',
      'margin-right',
    ]);
    const cleanInner = inner.replace(
      /<(td|th)\b([^>]*)>/gi,
      (_cellMatch, cellTag: string, cellAttrs: string) =>
        `<${cellTag}${stripInlineSizing(cellAttrs, ['width', 'min-width', 'max-width', 'height'])}>`,
    );
    return `<div class="blog-table-wrap"><table${cleanTableAttrs}>${cleanInner}</table></div>`;
  });
}

function cleanBlockquotes(html: string): string {
  return html.replace(
    /<blockquote\b([^>]*)>([\s\S]*?)<\/blockquote>/gi,
    (_m, attrs: string, inner: string) => {
      const cleanedInner = inner
        .replace(/(?:<br\s*\/?>\s*)+(?=(?:<\/(?:span|strong|em|b|i|p)>|\s)*$)/gi, '')
        .replace(/(?:<br\s*\/?>\s*)+(<\/span>)/gi, '$1')
        .replace(/(?:<br\s*\/?>\s*)+(<\/p>)/gi, '$1');
      return `<blockquote${attrs}>${cleanedInner}</blockquote>`;
    },
  );
}

function removeEmptyBlocks(html: string): string {
  const withoutComments = html.replace(/<!--[\s\S]*?-->/g, '');
  // Drop empty headings/paragraphs/divs containing only whitespace, &nbsp;, &zwnj;, <br>, or inline wrappers (no media/tables)
  const blockRegex = /<(p|h[1-6]|div)\b[^>]*>((?:(?!<\1\b)[\s\S])*?)<\/\1>/gi;
  let cleaned = withoutComments;
  for (let pass = 0; pass < 2; pass += 1) {
    cleaned = cleaned.replace(blockRegex, (full, _tag: string, inner: string) => {
      if (/<(?:img|video|audio|iframe|svg|table|hr|figure|object|embed)\b/i.test(inner)) {
        return full;
      }
      const visible = stripTags(inner).replace(/[\s\u00a0\u200b-\u200f\ufeff]/g, '');
      return visible.length === 0 ? '' : full;
    });
  }
  // Collapse 3+ consecutive <br> tags down to 2 so no giant vertical gaps remain
  cleaned = cleaned.replace(/(?:<br\s*\/?>\s*){3,}/gi, '<br><br>');
  // Trim trailing <br> right before closing </span>, </p>, </li>, or end of string
  return cleaned.replace(/(?:<br\s*\/?>\s*)+$/gi, '').trim();
}

type SuggestionPlacement = 'top' | 'middle' | 'bottom';

function pickSuggestionPlacement(seed: string): SuggestionPlacement {
  const placements: SuggestionPlacement[] = ['top', 'middle', 'bottom'];
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return placements[Math.abs(hash) % placements.length];
}

function getTinyMceFontBucket(value: number, unit: string): string {
  const normalizedUnit = unit.toLowerCase();
  const pt =
    normalizedUnit === 'pt'
      ? value
      : normalizedUnit === 'px'
        ? value * 0.75
        : value * 12;

  if (pt <= 9.5) return 'tm-fs-sm';
  if (pt <= 10.5) return 'tm-fs-10';
  if (pt <= 11.5) return 'tm-fs-11';
  if (pt <= 13) return 'tm-fs-12';
  if (pt <= 15) return 'tm-fs-14';
  if (pt <= 17) return 'tm-fs-16';
  if (pt <= 21) return 'tm-fs-18';
  if (pt <= 27) return 'tm-fs-24';
  return 'tm-fs-36';
}

function applyResponsiveTinyMceFontClasses(html: string): string {
  return html.replace(
    /<([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g,
    (full, tagName: string, attrs: string) => {
      const styleMatch = attrs.match(/\bstyle\s*=\s*(['"])([\s\S]*?)\1/i);
      if (!styleMatch) return full;

      const fsMatch = styleMatch[2].match(
        /(?:^|;)\s*font-size\s*:\s*([0-9]+(?:\.[0-9]+)?)(pt|px|rem|em)\b/i,
      );
      if (!fsMatch) return full;

      const bucket = getTinyMceFontBucket(Number(fsMatch[1]), fsMatch[2]);
      if (/\bclass\s*=\s*(['"])([^'"]*)\1/i.test(attrs)) {
        const updatedAttrs = attrs.replace(
          /\bclass\s*=\s*(['"])([^'"]*)\1/i,
          (_m, q: string, existing: string) =>
            existing.includes(bucket)
              ? `class=${q}${existing}${q}`
              : `class=${q}${existing} ${bucket}${q}`,
        );
        return `<${tagName}${updatedAttrs}>`;
      }
      return `<${tagName}${attrs} class="${bucket}">`;
    },
  );
}

function processTinyMceBody(rawHtml: string): {
  sanitizedHtml: string;
  toc: TocSection[];
} {
  const toc: TocSection[] = [];
  let headingIndex = 0;

  // Assign deterministic IDs to h2/h3 headings and collect them for TOC
  const withIds = applyResponsiveTinyMceFontClasses(
    removeEmptyBlocks(
      cleanBlockquotes(
        wrapResponsiveTables(normalizeRelativeMediaUrls(rawHtml)),
      ),
    ),
  )
    .replace(
      /<(h[23])(\b[^>]*)>([\s\S]*?)<\/\1>/gi,
      (_match, tag: string, attrs: string, inner: string) => {
        const headingText = stripTags(inner);
        const existingIdMatch = attrs.match(/\bid\s*=\s*(['"])([^'"]+)\1/i);
        const id = existingIdMatch?.[2] || `section-toc-${headingIndex + 1}`;
        headingIndex += 1;
        if (headingText) {
          toc.push({ id, title: headingText });
        }
        if (existingIdMatch) {
          return `<${tag}${attrs}>${inner}</${tag}>`;
        }
        return `<${tag}${attrs} id="${id}">${inner}</${tag}>`;
      },
    )
    // Ensure only the page hero title uses <h1>; demote any <h1> inside editor HTML to <h2>
    .replace(/<(\/?)h1(\b[^>]*)>/gi, '<$1h2$2>');

  const sanitizedHtml =
    typeof window !== 'undefined' && typeof DOMPurify?.sanitize === 'function'
      ? DOMPurify.sanitize(withIds, {
          ALLOWED_TAGS: [
            'h1',
            'h2',
            'h3',
            'h4',
            'h5',
            'h6',
            'p',
            'br',
            'hr',
            'strong',
            'b',
            'em',
            'i',
            'u',
            's',
            'strike',
            'mark',
            'span',
            'div',
            'a',
            'ul',
            'ol',
            'li',
            'blockquote',
            'pre',
            'code',
            'figure',
            'figcaption',
            'img',
            'table',
            'tr',
            'td',
            'th',
            'tbody',
            'thead',
            'tfoot',
            'video',
            'source',
          ],
          ALLOWED_ATTR: [
            'id',
            'style',
            'class',
            'dir',
            'href',
            'target',
            'rel',
            'src',
            'alt',
            'title',
            'width',
            'height',
            'loading',
            'colspan',
            'rowspan',
            'controls',
            'poster',
            'type',
          ],
        })
      : withIds
          .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
          .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
          .replace(/\son\w+\s*=\s*(['"]).*?\1/gi, '');

  return { sanitizedHtml, toc };
}

function parseViewCount(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const cleaned = value.replace(/[^\d]/g, '');
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function mapApiToSidebarItem(
  raw: Record<string, unknown>,
  idx: number,
): SidebarArticleItem {
  const rawCategory = raw.category as
    | { title?: string }
    | string
    | undefined;
  const categoryTitle =
    (typeof rawCategory === 'object' && rawCategory?.title) ||
    (typeof rawCategory === 'string' && rawCategory) ||
    (typeof raw.category_title === 'string' && raw.category_title) ||
    'مجله گردشگری';
  const detailedDate = formatDetailedPersianDateTime(
    typeof raw.published_date_jalali === 'string'
      ? raw.published_date_jalali
      : null,
    typeof raw.published_date === 'string' ? raw.published_date : null,
  );
  return {
    id: String(raw.id ?? raw.slug ?? `sidebar-${idx}`),
    title: String(raw.title ?? 'مقاله گردشگری'),
    slug: String(raw.slug ?? `article-${idx + 1}`),
    image: normalizeBlogImageUrl(
      typeof raw.thumbnail === 'string'
        ? raw.thumbnail
        : typeof raw.image === 'string'
          ? raw.image
          : null,
    ),
    dateLabel: extractDateOnlyPersian(detailedDate),
    categoryTitle,
    viewCount: parseViewCount(raw.view_count ?? raw.views),
  };
}

function SidebarArticleListBox({
  title,
  items,
  defaultOpen = true,
}: {
  title: string;
  items: SidebarArticleItem[];
  defaultOpen?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="rounded-2xl bg-transparent">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex w-full items-center justify-between rounded-lg border border-zinc-200/80 bg-white px-4 py-3.5 text-right transition hover:border-zinc-300"
      >
        <span className="text-[13px] font-extrabold text-zinc-900 sm:text-sm">
          {title}
        </span>
        {isOpen ? (
          <ChevronUp className="size-4 shrink-0 text-zinc-500" />
        ) : (
          <ChevronDown className="size-4 shrink-0 text-zinc-500" />
        )}
      </button>

      {isOpen && (
        <div className="mt-4 flex flex-col gap-4 px-1">
          {items.length === 0 ? (
            <p className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50/70 px-3.5 py-4 text-center text-xs font-medium text-zinc-400">
              مقاله‌ای در این بخش ثبت نشده است.
            </p>
          ) : (
            items.map((item) => (
              <Link
                key={item.id}
                href={`/blog/${encodeURIComponent(item.slug)}`}
                className="group flex items-start justify-between gap-3 transition"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-1 text-right">
                  <h4 className="line-clamp-2 text-xs font-extrabold leading-5 text-zinc-900 transition-colors group-hover:text-[#4E5EE8]">
                    {item.title}
                  </h4>
                  <span className="text-[11px] font-semibold text-zinc-400">
                    {item.dateLabel}
                  </span>
                  <span className="text-[11px] font-semibold text-zinc-500">
                    {item.categoryTitle}
                  </span>
                </div>

                {item.image && (
                  <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-zinc-100 sm:size-[70px]">
                    <Image
                      fill
                      src={item.image}
                      alt={item.title}
                      sizes="72px"
                      referrerPolicy="no-referrer"
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                )}
              </Link>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function ArticleGalleryCarousel({ images }: { images: string[] }) {
  const swiperRef = useRef<SwiperType | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const total = images.length;
  const maxVisibleDots = 7;
  const windowStart =
    total <= maxVisibleDots
      ? 0
      : Math.min(
          Math.max(0, activeIndex - Math.floor(maxVisibleDots / 2)),
          total - maxVisibleDots,
        );
  const visibleDots = images.slice(windowStart, windowStart + maxVisibleDots);

  return (
    <div className="my-2 w-full">
      <div className="overflow-hidden rounded-2xl bg-zinc-50 shadow-[0_0.75rem_1.5rem_rgba(0,0,0,0.05)]">
        <Swiper
          slidesPerView={1}
          spaceBetween={0}
          autoHeight
          observer
          observeParents
          onSwiper={(swiper) => {
            swiperRef.current = swiper;
          }}
          onSlideChange={(swiper) => {
            setActiveIndex(swiper.activeIndex);
            swiper.updateAutoHeight();
          }}
        >
          {images.map((src, idx) => (
            <SwiperSlide key={`${src}-${idx}`}>
              <div className="flex w-full items-center justify-center bg-zinc-50">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={src}
                  alt={`تصویر گالری ${idx + 1}`}
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onLoad={() => swiperRef.current?.updateAutoHeight()}
                  className="block h-auto max-h-[80vh] w-full object-contain"
                />
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      </div>

      {/* Gallery Footer Row: Label on Right, Arrows + Dots on Left */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-bold text-zinc-500 tabular-nums">
          گالری تصویر : {toPersianDigits(total)} از{' '}
          {toPersianDigits(activeIndex + 1)}
        </span>

        <div className="flex items-center gap-2.5" dir="ltr">
          <button
            type="button"
            onClick={() => swiperRef.current?.slidePrev()}
            disabled={activeIndex === 0}
            aria-label="تصویر قبلی"
            className="flex size-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition hover:bg-zinc-100 disabled:opacity-40"
          >
            <ChevronLeft className="size-4" />
          </button>

          <div className="flex items-center gap-1.5 px-1">
            {visibleDots.map((_, offset) => {
              const realIdx = windowStart + offset;
              const isCurrent = realIdx === activeIndex;
              return (
                <button
                  key={realIdx}
                  type="button"
                  aria-label={`رفتن به تصویر ${realIdx + 1}`}
                  aria-current={isCurrent ? 'true' : undefined}
                  onClick={() => swiperRef.current?.slideTo(realIdx)}
                  className={`h-1.5 rounded-full transition-all ${
                    isCurrent
                      ? 'w-4 bg-zinc-900'
                      : 'w-1.5 bg-zinc-300 hover:bg-zinc-400'
                  }`}
                />
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => swiperRef.current?.slideNext()}
            disabled={activeIndex >= total - 1}
            aria-label="تصویر بعدی"
            className="flex size-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition hover:bg-zinc-100 disabled:opacity-40"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

function ArticleVideoPlayer({
  posterUrl,
  title,
  videoUrl,
}: {
  posterUrl: string;
  title: string;
  videoUrl?: string;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [progress, setProgress] = useState(22);

  useEffect(() => {
    if (videoUrl || !isPlaying) return;
    const timer = window.setInterval(() => {
      setProgress((prev) => (prev >= 100 ? 0 : prev + 1));
    }, 300);
    return () => window.clearInterval(timer);
  }, [isPlaying, videoUrl]);

  const togglePlay = () => {
    if (videoUrl && videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play().catch(() => {});
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
      return;
    }
    setIsPlaying((prev) => !prev);
  };

  const toggleMute = () => {
    if (videoUrl && videoRef.current) {
      videoRef.current.muted = !isMuted;
    }
    setIsMuted((prev) => !prev);
  };

  return (
    <div className="group relative my-2 h-[240px] w-full overflow-hidden rounded-2xl bg-zinc-900 shadow-[0_0.75rem_1.5rem_rgba(0,0,0,0.08)] sm:h-[340px] lg:h-[390px]">
      {videoUrl ? (
        <video
          ref={videoRef}
          src={videoUrl}
          poster={posterUrl}
          muted={isMuted}
          onTimeUpdate={(e) => {
            const el = e.currentTarget;
            if (el.duration > 0) {
              setProgress((el.currentTime / el.duration) * 100);
            }
          }}
          onEnded={() => setIsPlaying(false)}
          className="h-full w-full object-cover"
        />
      ) : (
        <Image
          fill
          src={posterUrl}
          alt={title}
          sizes="(max-width: 1024px) 100vw, 68vw"
          referrerPolicy="no-referrer"
          className="object-cover transition-transform duration-700 group-hover:scale-105"
        />
      )}

      {/* Dark scrim */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-black/20" />

      {/* Centered Circular Play Button */}
      <button
        type="button"
        onClick={togglePlay}
        aria-label={isPlaying ? 'توقف ویدیو' : 'پخش ویدیو'}
        className="absolute left-1/2 top-1/2 flex size-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white/90 bg-white/15 text-white backdrop-blur-sm transition hover:scale-105 hover:bg-white/25 sm:size-[72px]"
      >
        {isPlaying ? (
          <Pause className="size-7 fill-white" />
        ) : (
          <Play className="size-7 translate-x-0.5 fill-white" />
        )}
      </button>

      {/* Bottom Control Bar */}
      <div
        dir="ltr"
        className="absolute inset-x-0 bottom-0 flex items-center gap-3 px-4 py-3.5 text-white sm:px-6"
      >
        <button
          type="button"
          onClick={() => setProgress(0)}
          aria-label="بازگشت به ابتدا"
          className="text-white/85 transition hover:text-white"
        >
          <SkipBack className="size-4 fill-current" />
        </button>

        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? 'توقف' : 'پخش'}
          className="text-white transition hover:scale-105"
        >
          {isPlaying ? (
            <Pause className="size-4 fill-current" />
          ) : (
            <Play className="size-4 fill-current" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setProgress((prev) => Math.min(100, prev + 15))}
          aria-label="جلو بردن"
          className="text-white/85 transition hover:text-white"
        >
          <SkipForward className="size-4 fill-current" />
        </button>

        <button
          type="button"
          aria-label="نوار پیشرفت ویدیو"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const pct = Math.max(
              0,
              Math.min(100, ((e.clientX - rect.left) / rect.width) * 100),
            );
            setProgress(pct);
            if (videoUrl && videoRef.current && videoRef.current.duration) {
              videoRef.current.currentTime =
                (pct / 100) * videoRef.current.duration;
            }
          }}
          className="relative mx-1 flex h-4 flex-1 items-center"
        >
          <span className="h-1 w-full overflow-hidden rounded-full bg-white/35">
            <span
              className="block h-full rounded-full bg-white transition-all duration-150"
              style={{ width: `${progress}%` }}
            />
          </span>
        </button>

        <button
          type="button"
          onClick={toggleMute}
          aria-label={isMuted ? 'وصل صدا' : 'قطع صدا'}
          className="text-white/85 transition hover:text-white"
        >
          {isMuted ? (
            <VolumeX className="size-4" />
          ) : (
            <Volume2 className="size-4" />
          )}
        </button>
      </div>
    </div>
  );
}

export default function BlogArticleDetailContent({
  articleSlug,
  title,
  categoryTitle,
  categorySlug,
  summary,
  bodyHtml,
  imageUrl,
  tags,
  galleryImages,
  videoUrl,
  videoPoster,
  readingSuggestionItem,
  similarArticlesFromApi,
}: BlogArticleDetailContentProps) {
  const [activeTocId, setActiveTocId] = useState('');
  const [activeTag, setActiveTag] = useState<string>('');
  const similarSwiperRef = useRef<SwiperType | null>(null);
  const [similarNavState, setSimilarNavState] = useState({
    isBeginning: true,
    isEnd: false,
  });

  const processedTinyMce = useMemo(
    () => (bodyHtml ? processTinyMceBody(bodyHtml) : null),
    [bodyHtml],
  );

  const hasTinyMceBody = Boolean(processedTinyMce?.sanitizedHtml?.trim());

  const splitTinyMceBody = useMemo(() => {
    if (!processedTinyMce?.sanitizedHtml) {
      return { before: '', after: '' };
    }
    return splitHtmlAtMiddle(processedTinyMce.sanitizedHtml);
  }, [processedTinyMce]);

  const sections: TocSection[] = useMemo(() => {
    if (hasTinyMceBody && processedTinyMce && processedTinyMce.toc.length > 0) {
      return processedTinyMce.toc;
    }
    if (hasTinyMceBody) {
      return [{ id: 'section-1', title }];
    }
    return [];
  }, [hasTinyMceBody, processedTinyMce, title]);

  const effectiveActiveTocId = activeTocId || sections[0]?.id || '';

  // Track active section heading in TOC via IntersectionObserver
  useEffect(() => {
    const elements = sections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible?.target?.id) {
          setActiveTocId(visible.target.id);
        }
      },
      { rootMargin: '-20% 0px -65% 0px', threshold: 0.1 },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [sections]);

  // Fetch Top 5 Most Viewed articles sorted strictly by view_count descending
  const { data: apiPopular } = useQuery<SidebarArticleItem[]>({
    queryKey: ['blog-detail-sidebar-popular'],
    queryFn: async () => {
      try {
        const res = await generalInstance.get('/blog/articles/', {
          params: { sort: 'popular', page_size: 5 },
        });
        const list = Array.isArray(res.data?.results)
          ? res.data.results
          : Array.isArray(res.data)
            ? res.data
            : [];
        return list
          .map(mapApiToSidebarItem)
          .sort((a: SidebarArticleItem, b: SidebarArticleItem) => b.viewCount - a.viewCount)
          .slice(0, 5);
      } catch {
        return [];
      }
    },
    staleTime: 0,
    refetchOnMount: 'always',
    retry: false,
  });

  // Always fetch Top 5 Latest/Updated articles
  const { data: apiLatest } = useQuery<SidebarArticleItem[]>({
    queryKey: ['blog-detail-sidebar-latest'],
    queryFn: async () => {
      try {
        const res = await generalInstance.get('/blog/articles/', {
          params: { sort: 'updated', page_size: 5 },
        });
        const list = Array.isArray(res.data?.results)
          ? res.data.results
          : Array.isArray(res.data)
            ? res.data
            : [];
        return list.slice(0, 5).map(mapApiToSidebarItem);
      } catch {
        return [];
      }
    },
    staleTime: 0,
    refetchOnMount: 'always',
    retry: false,
  });

  // Fetch Similar blogs in the SAME category (only if backend detail didn't provide similar_articles)
  const { data: apiSimilarBlogs } = useQuery<EngagingBlogItem[]>({
    enabled: !similarArticlesFromApi || similarArticlesFromApi.length === 0,
    queryKey: ['blog-detail-similar', categorySlug, articleSlug],
    queryFn: async () => {
      try {
        const res = await generalInstance.get('/blog/articles/', {
          params: { category: categorySlug, page_size: 12 },
        });
        const list = Array.isArray(res.data?.results)
          ? res.data.results
          : Array.isArray(res.data)
            ? res.data
            : [];
        return list
          .map(mapApiEngagingArticle)
          .filter((item: EngagingBlogItem) => item.slug !== articleSlug);
      } catch {
        return [];
      }
    },
    staleTime: 0,
    refetchOnMount: 'always',
    retry: false,
  });

  const popularItems: SidebarArticleItem[] = useMemo(() => {
    if (apiPopular && apiPopular.length > 0) {
      return [...apiPopular]
        .sort((a, b) => b.viewCount - a.viewCount)
        .slice(0, 5);
    }
    return [];
  }, [apiPopular]);

  const latestItems: SidebarArticleItem[] = useMemo(() => {
    if (apiLatest && apiLatest.length > 0) {
      return apiLatest.slice(0, 5);
    }
    return [];
  }, [apiLatest]);

  const similarBlogs: EngagingBlogItem[] = useMemo(() => {
    if (similarArticlesFromApi && similarArticlesFromApi.length > 0) {
      return similarArticlesFromApi;
    }
    if (apiSimilarBlogs && apiSimilarBlogs.length > 0) {
      return apiSimilarBlogs;
    }
    return [];
  }, [similarArticlesFromApi, apiSimilarBlogs]);

  const readingSuggestion = readingSuggestionItem ?? similarBlogs[0] ?? null;

  const suggestionPlacement = useMemo<SuggestionPlacement>(
    () => pickSuggestionPlacement(articleSlug || title || ''),
    [articleSlug, title],
  );

  const resolvedGallery =
    galleryImages && galleryImages.length > 0 ? galleryImages : [];

  const resolvedTags = tags && tags.length > 0 ? tags : [];

  const scrollToSection = (id: string) => {
    setActiveTocId(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const syncSimilarNav = (swiper: SwiperType) => {
    setSimilarNavState({
      isBeginning: swiper.isBeginning,
      isEnd: swiper.isEnd,
    });
  };

  const readingSuggestionCard = readingSuggestion ? (
    <Link
      href={`/blog/${encodeURIComponent(readingSuggestion.slug)}`}
      className="group my-1 flex items-center gap-4 rounded-2xl border border-zinc-200/80 bg-white px-4 py-3.5 shadow-[0_0.5rem_1rem_rgba(0,0,0,0.02)] transition hover:border-red-200 hover:shadow-[0_0.5rem_1.25rem_rgba(243,15,38,0.06)] sm:px-5"
    >
      <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-red-50 text-cs-red transition group-hover:scale-105">
        <Award className="size-6" />
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1 text-right">
        <span className="text-xs font-extrabold text-zinc-900 sm:text-[13px]">
          پیشنهاد خواندنی
        </span>
        <span className="truncate text-xs font-medium text-zinc-500 transition-colors group-hover:text-zinc-800 sm:text-[13px]">
          {readingSuggestion.title}
        </span>
      </div>
    </Link>
  ) : null;

  return (
    <div className="mt-8 w-full text-right" dir="rtl">
      {/* Main 2-Column Content + Sticky Sidebar */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1fr_310px] lg:gap-10 xl:grid-cols-[1fr_330px]">
        {/* Right Column: Article Body */}
        <article className="flex min-w-0 flex-col gap-6">
          {hasTinyMceBody && processedTinyMce ? (
            <>
              {suggestionPlacement === 'top' && readingSuggestionCard}

              {/* TinyMCE HTML Body (same sanitization pattern as Rules page) */}
              <section id="section-1" className="scroll-mt-28 flex flex-col gap-5">
                <div
                  suppressHydrationWarning
                  className="rules-content blog-table-scrollbar text-justify text-xs font-medium leading-[2rem] text-zinc-600 sm:text-sm sm:leading-[2.15rem] [&_a]:font-bold [&_a]:text-cs-red [&_a]:underline-offset-4 hover:[&_a]:underline [&_figure]:my-4 [&_figcaption]:mt-2 [&_figcaption]:text-center [&_figcaption]:text-xs [&_figcaption]:text-zinc-400 [&_h1]:mt-4 [&_h1]:text-xl [&_h1]:font-extrabold [&_h1]:text-zinc-900 [&_h2]:scroll-mt-28 [&_h2]:mt-6 [&_h2]:mb-2 [&_h2]:text-base [&_h2]:font-extrabold [&_h2]:text-zinc-900 sm:[&_h2]:text-lg [&_h3]:scroll-mt-28 [&_h3]:mt-5 [&_h3]:mb-2 [&_h3]:text-[15px] [&_h3]:font-extrabold [&_h3]:text-zinc-800 sm:[&_h3]:text-base [&_h4]:mt-4 [&_h4]:font-bold [&_h4]:text-zinc-800 [&_hr]:my-6 [&_hr]:border-dashed [&_hr]:border-zinc-200 [&_img]:my-4 [&_img]:h-auto [&_img]:w-full [&_img]:rounded-2xl [&_img]:object-cover [&_img]:shadow-[0_0.75rem_1.5rem_rgba(0,0,0,0.05)] [&_li]:my-1.5 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pr-6 [&_p]:my-3 [&_pre]:my-4 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:bg-zinc-900 [&_pre]:p-4 [&_pre]:text-xs [&_pre]:text-zinc-100 [&_strong]:font-extrabold [&_strong]:text-zinc-900 [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pr-6 [&_video]:my-4 [&_video]:w-full [&_video]:rounded-2xl"
                  dangerouslySetInnerHTML={{
                    __html:
                      (resolvedGallery.length > 0 ||
                        suggestionPlacement === 'middle') &&
                      splitTinyMceBody.after
                        ? splitTinyMceBody.before
                        : processedTinyMce.sanitizedHtml,
                  }}
                />

                {resolvedGallery.length > 0 && (
                  <ArticleGalleryCarousel images={resolvedGallery} />
                )}

                {suggestionPlacement === 'middle' && readingSuggestionCard}

                {(resolvedGallery.length > 0 ||
                  suggestionPlacement === 'middle') &&
                  splitTinyMceBody.after && (
                    <div
                      suppressHydrationWarning
                      className="rules-content blog-table-scrollbar text-justify text-xs font-medium leading-[2rem] text-zinc-600 sm:text-sm sm:leading-[2.15rem] [&_a]:font-bold [&_a]:text-cs-red [&_a]:underline-offset-4 hover:[&_a]:underline [&_figure]:my-4 [&_figcaption]:mt-2 [&_figcaption]:text-center [&_figcaption]:text-xs [&_figcaption]:text-zinc-400 [&_h1]:mt-4 [&_h1]:text-xl [&_h1]:font-extrabold [&_h1]:text-zinc-900 [&_h2]:scroll-mt-28 [&_h2]:mt-6 [&_h2]:mb-2 [&_h2]:text-base [&_h2]:font-extrabold [&_h2]:text-zinc-900 sm:[&_h2]:text-lg [&_h3]:scroll-mt-28 [&_h3]:mt-5 [&_h3]:mb-2 [&_h3]:text-[15px] [&_h3]:font-extrabold [&_h3]:text-zinc-800 sm:[&_h3]:text-base [&_h4]:mt-4 [&_h4]:font-bold [&_h4]:text-zinc-800 [&_hr]:my-6 [&_hr]:border-dashed [&_hr]:border-zinc-200 [&_img]:my-4 [&_img]:h-auto [&_img]:w-full [&_img]:rounded-2xl [&_img]:object-cover [&_img]:shadow-[0_0.75rem_1.5rem_rgba(0,0,0,0.05)] [&_li]:my-1.5 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pr-6 [&_p]:my-3 [&_pre]:my-4 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:bg-zinc-900 [&_pre]:p-4 [&_pre]:text-xs [&_pre]:text-zinc-100 [&_strong]:font-extrabold [&_strong]:text-zinc-900 [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pr-6 [&_video]:my-4 [&_video]:w-full [&_video]:rounded-2xl"
                      dangerouslySetInnerHTML={{
                        __html: splitTinyMceBody.after,
                      }}
                    />
                  )}
              </section>

              {videoUrl && (
                <ArticleVideoPlayer
                  posterUrl={videoPoster || imageUrl}
                  title={title}
                  videoUrl={videoUrl}
                />
              )}

              {suggestionPlacement === 'bottom' && readingSuggestionCard}
            </>
          ) : (
            <section id="section-1" className="scroll-mt-28 flex flex-col gap-5">
              {summary && (
                <p className="text-justify text-xs font-medium leading-[1.95rem] text-zinc-500 sm:text-sm sm:leading-[2.1rem]">
                  {summary}
                </p>
              )}
              {imageUrl && (
                <div className="relative h-[240px] w-full overflow-hidden rounded-2xl bg-zinc-100 shadow-[0_0.75rem_1.5rem_rgba(0,0,0,0.05)] sm:h-[340px] lg:h-[400px]">
                  <Image
                    fill
                    src={imageUrl}
                    alt={title}
                    sizes="(max-width: 1024px) 100vw, 68vw"
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                </div>
              )}
              <div className="rounded-2xl border border-dashed border-zinc-200 bg-zinc-50/70 px-5 py-6 text-center text-xs font-medium text-zinc-400 sm:text-sm">
                محتوای کامل این مقاله هنوز ثبت نشده است.
              </div>

              {resolvedGallery.length > 0 && (
                <ArticleGalleryCarousel images={resolvedGallery} />
              )}

              {videoUrl && (
                <ArticleVideoPlayer
                  posterUrl={videoPoster || imageUrl}
                  title={title}
                  videoUrl={videoUrl}
                />
              )}

              {readingSuggestion && (
                <Link
                  href={`/blog/${encodeURIComponent(readingSuggestion.slug)}`}
                  className="group my-1 flex items-center gap-4 rounded-2xl border border-zinc-200/80 bg-white px-4 py-3.5 shadow-[0_0.5rem_1rem_rgba(0,0,0,0.02)] transition hover:border-red-200 hover:shadow-[0_0.5rem_1.25rem_rgba(243,15,38,0.06)] sm:px-5"
                >
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-red-50 text-cs-red transition group-hover:scale-105">
                    <Award className="size-6" />
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col gap-1 text-right">
                    <span className="text-xs font-extrabold text-zinc-900 sm:text-[13px]">
                      پیشنهاد خواندنی
                    </span>
                    <span className="truncate text-xs font-medium text-zinc-500 transition-colors group-hover:text-zinc-800 sm:text-[13px]">
                      {readingSuggestion.title}
                    </span>
                  </div>
                </Link>
              )}
            </section>
          )}

          {/* Dashed Divider & Single-line Horizontal Tags Swiper */}
          {resolvedTags.length > 0 && (
            <nav
              aria-label="برچسب‌های مقاله"
              className="mt-4 border-t border-dashed border-zinc-300 pt-6"
            >
              <h2 className="sr-only">برچسب‌های مرتبط با مقاله</h2>
              <div className="flex items-center gap-3">
                <div
                  aria-hidden="true"
                  className="flex size-10 shrink-0 items-center justify-center rounded-xl text-zinc-600"
                >
                  <Tag className="size-5" />
                </div>

                <div className="min-w-0 flex-1">
                  <Swiper
                    slidesPerView="auto"
                    spaceBetween={10}
                    className="!py-1"
                  >
                    {resolvedTags.map((tagLabel, idx) => {
                      const isActive = activeTag === tagLabel;
                      return (
                        <SwiperSlide key={`${tagLabel}-${idx}`} className="!w-auto select-none">
                          <Link
                            href={`/blog?view=articles&q=${encodeURIComponent(tagLabel)}`}
                            rel="tag nofollow"
                            title={`مشاهده مقالات مرتبط با ${tagLabel}`}
                            aria-current={isActive ? 'true' : undefined}
                            onClick={() => setActiveTag(tagLabel)}
                            className={`inline-flex h-10 items-center justify-center whitespace-nowrap rounded-xl px-5 text-xs font-bold transition ${
                              isActive
                                ? 'bg-zinc-900 text-white'
                                : 'bg-zinc-100/90 text-zinc-600 hover:bg-zinc-200/80 hover:text-zinc-900'
                            }`}
                          >
                            {tagLabel}
                          </Link>
                        </SwiperSlide>
                      );
                    })}
                  </Swiper>
                </div>
              </div>
            </nav>
          )}
        </article>

        {/* Left Column: Sticky Scrollable Sidebar */}
        <aside className="aside-slim-scrollbar flex flex-col gap-6 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:pl-2">
          <SidebarArticleListBox
            title="پر بازدید ترین مقاله ها"
            items={popularItems}
            defaultOpen={true}
          />

          <SidebarArticleListBox
            title="بروز ترین و جذاب ترین مقاله"
            items={latestItems}
            defaultOpen={true}
          />

          {/* Quick Headings Access (TOC) */}
          {sections.length > 0 && (
            <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-[0_0.5rem_1rem_rgba(0,0,0,0.02)]">
              <h3 className="mb-4 text-right text-[13px] font-extrabold text-zinc-900 sm:text-sm">
                دسترسی سریع عناوین
              </h3>
              <ul className="flex flex-col gap-3">
                {sections.map((section) => {
                  const isActive = effectiveActiveTocId === section.id;
                  return (
                    <li key={section.id}>
                      <button
                        type="button"
                        onClick={() => scrollToSection(section.id)}
                        className={`flex w-full items-start gap-2 text-right text-xs leading-6 transition ${
                          isActive
                            ? 'font-extrabold text-zinc-900'
                            : 'font-medium text-zinc-400 hover:text-zinc-700'
                        }`}
                      >
                        <span
                          className={`mt-2.5 size-1.5 shrink-0 rounded-full transition ${
                            isActive ? 'bg-zinc-900' : 'bg-zinc-300'
                          }`}
                        />
                        <span className="line-clamp-1">{section.title}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </aside>
      </div>

      {/* Full-Width Similar Blogs Carousel (same category) */}
      {similarBlogs.length > 0 && (
      <section className="mt-14 w-full pb-6">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div className="flex flex-col gap-1 text-right">
            <h2 className="text-base font-extrabold text-zinc-900 sm:text-lg">
              بلاگ های پیشنهادی مشابه
            </h2>
            <p className="text-xs font-medium text-zinc-400 sm:text-[13px]">
              بلاگ های محبوب و جذاب زروان تریپ  حتما بخون!
            </p>
          </div>

          {similarBlogs.length > 4 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => similarSwiperRef.current?.slidePrev()}
                disabled={similarNavState.isBeginning}
                aria-label="اسلاید قبلی"
                className="flex size-10 items-center justify-center rounded-xl bg-zinc-100 text-zinc-700 transition hover:bg-zinc-200 disabled:opacity-40"
              >
                <ChevronRight className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => similarSwiperRef.current?.slideNext()}
                disabled={similarNavState.isEnd}
                aria-label="اسلاید بعدی"
                className="flex size-10 items-center justify-center rounded-xl bg-zinc-100 text-zinc-700 transition hover:bg-zinc-200 disabled:opacity-40"
              >
                <ChevronLeft className="size-4" />
              </button>
            </div>
          )}
        </div>

        <Swiper
          modules={[Navigation]}
          breakpoints={{
            0: { slidesPerView: 1.15, spaceBetween: 14 },
            520: { slidesPerView: 1.85, spaceBetween: 16 },
            768: { slidesPerView: 2.5, spaceBetween: 20 },
            1024: { slidesPerView: 3.35, spaceBetween: 20 },
            1280: { slidesPerView: 4, spaceBetween: 20 },
          }}
          onSwiper={(swiper) => {
            similarSwiperRef.current = swiper;
            syncSimilarNav(swiper);
          }}
          onSlideChange={syncSimilarNav}
          onResize={syncSimilarNav}
          className="overflow-hidden rounded-2xl [&>.swiper-wrapper]:rounded-2xl"
        >
          {similarBlogs.map((blog) => (
            <SwiperSlide key={blog.id} className="!h-auto select-none">
              <article className="group flex h-full flex-col rounded-2xl border border-zinc-100 bg-white p-2.5 shadow-[0_0.5rem_1rem_rgba(0,0,0,0.03)] sm:p-3">
                <Link
                  href={`/blog/${encodeURIComponent(blog.slug)}`}
                  className="relative block h-44 w-full overflow-hidden rounded-xl bg-zinc-100 sm:h-48"
                >
                  <Image
                    fill
                    src={blog.image}
                    alt={blog.title}
                    sizes="(max-width: 640px) 85vw, (max-width: 1024px) 42vw, 25vw"
                    referrerPolicy="no-referrer"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute right-2.5 top-2.5 z-10 inline-flex items-center justify-center rounded-lg bg-[#4E5EE8] px-3 py-1 text-[11px] font-semibold text-white shadow-sm sm:right-3 sm:top-3 sm:px-3.5 sm:py-1.5">
                    {blog.categoryTitle}
                  </span>
                </Link>

                <div className="mt-3 flex flex-1 flex-col gap-2 px-1 text-right sm:mt-3.5 sm:px-1.5">
                  <Link href={`/blog/${encodeURIComponent(blog.slug)}`}>
                    <h3 className="line-clamp-2 min-h-[2.75rem] text-[14px] font-extrabold leading-[1.375rem] text-zinc-900 transition-colors duration-200 group-hover:text-[#4E5EE8] sm:line-clamp-1 sm:min-h-0 sm:truncate sm:text-[15px]">
                      {blog.title}
                    </h3>
                  </Link>

                  <p className="line-clamp-3 h-[3.95rem] overflow-hidden text-justify text-xs font-medium leading-[1.3125rem] text-zinc-400 sm:line-clamp-4 sm:h-[5.25rem]">
                    {blog.summary}
                  </p>

                  <div className="mt-auto flex items-center justify-between pt-2.5 sm:pt-3">
                    <Link
                      href={`/blog/${encodeURIComponent(blog.slug)}`}
                      className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-zinc-100 px-4 text-xs font-bold text-zinc-800 transition-colors duration-200 hover:bg-[#252525] hover:text-white sm:h-10 sm:px-5"
                    >
                      مطالعه بیشتر
                    </Link>

                    <span className="text-xs font-bold tracking-wide text-zinc-700 tabular-nums">
                      {blog.dateNumeric}
                    </span>
                  </div>
                </div>
              </article>
            </SwiperSlide>
          ))}
        </Swiper>
      </section>
      )}
    </div>
  );
}
