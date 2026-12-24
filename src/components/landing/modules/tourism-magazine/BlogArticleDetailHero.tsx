'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ChevronLeft,
  Copy,
  Check,
  Eye,
} from 'lucide-react';
import { ICTelegram, ICWhatsApp } from '@/components/icons';
import {
  formatDetailedPersianDateTime,
  toPersianDigits,
} from './blogArticlesData';
import ArticleFavoriteButton from './ArticleFavoriteButton';

type BlogArticleDetailHeroProps = {
  articleId?: number;
  articleSlug: string;
  title: string;
  categoryTitle?: string;
  categorySlug?: string;
  summary?: string;
  imageUrl?: string;
  dateStr?: string;
  publishedDate?: string;
  authorName?: string;
  viewCount?: number | string;
  shareUrl?: string;
  shortLink?: string;
};

export default function BlogArticleDetailHero({
  articleId,
  articleSlug,
  title,
  categoryTitle,
  categorySlug,
  summary,
  imageUrl,
  dateStr,
  publishedDate,
  authorName,
  viewCount,
  shareUrl = '',
  shortLink,
}: BlogArticleDetailHeroProps) {
  const [copied, setCopied] = useState(false);

  const displayShortLink =
    shortLink?.trim() ||
    (articleId
      ? `zarvantrip.com/?p=${articleId}`
      : shareUrl.replace(/^https?:\/\//, ''));

  const handleCopyLink = () => {
    if (typeof window !== 'undefined') {
      const currentUrl = shortLink?.trim() || window.location.href || shareUrl;
      navigator.clipboard.writeText(currentUrl).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const formattedDate = dateStr
    ? dateStr.includes('ماه') && dateStr.includes('|')
      ? toPersianDigits(dateStr)
      : formatDetailedPersianDateTime(dateStr, publishedDate)
    : publishedDate
      ? formatDetailedPersianDateTime(null, publishedDate)
      : '';

  return (
    <div className="w-full pt-6 sm:pt-8 text-right" dir="rtl">
      {/* Breadcrumb */}
      <nav aria-label="مسیریاب" className="mb-6 flex flex-wrap items-center gap-2 text-xs font-semibold text-zinc-500">
        <Link href="/blog" className="transition hover:text-zinc-900">
          مجله گردشگری
        </Link>
        {categoryTitle && (
          <>
            <ChevronLeft className="size-3.5 text-zinc-400" />
            <Link
              href={
                categorySlug
                  ? `/blog?category=${encodeURIComponent(categorySlug)}`
                  : '/blog'
              }
              className="transition hover:text-zinc-900"
            >
              دسته {categoryTitle}
            </Link>
          </>
        )}
        <ChevronLeft className="size-3.5 text-zinc-400" />
        <span className="truncate max-w-[240px] sm:max-w-md text-zinc-800 font-bold">
          {title}
        </span>
      </nav>

      {/* Hero Container: Image on Right, Texts on Left in RTL */}
      <div
        className={`grid grid-cols-1 items-start gap-8 border-b border-zinc-200/80 pb-8 ${
          imageUrl ? 'lg:grid-cols-[0.9fr_1.1fr] lg:gap-10' : ''
        }`}
      >
        {/* Right Column: Featured Image with Category Badge */}
        {imageUrl && (
          <div className="relative h-[220px] w-full overflow-hidden rounded-3xl bg-zinc-100 shadow-[0_1rem_2rem_rgba(0,0,0,0.06)] sm:h-[270px] lg:h-[300px]">
            <Image
              fill
              src={imageUrl}
              alt={title}
              sizes="(max-width: 1024px) 100vw, 50vw"
              referrerPolicy="no-referrer"
              className="object-cover transition-transform duration-700 hover:scale-105"
            />
            {categoryTitle && (
              <span className="absolute right-4 top-4 z-10 inline-flex items-center justify-center rounded-xl bg-[#4E5EE8] px-4 py-2 text-xs font-extrabold text-white shadow-md">
                {categoryTitle}
              </span>
            )}
          </div>
        )}

        {/* Left Column: Title, Summary, Meta, and Action Bar */}
        <div className="flex flex-col gap-5">
          <h1 className="mt-2 text-base font-extrabold leading-7 text-zinc-900 sm:text-xl sm:leading-9 lg:text-2xl">
            {title}
          </h1>

          {summary && (
            <p className="text-justify text-xs font-medium leading-[1.85rem] text-zinc-500 sm:text-sm sm:leading-[2rem]">
              {summary}
            </p>
          )}

          {/* Date & Author Meta */}
          {(formattedDate || authorName) && (
            <div className="flex flex-col gap-1.5 text-xs sm:text-[13px] font-medium text-zinc-500">
              {formattedDate && <span>{formattedDate}</span>}
              {authorName && <span>نویسنده مقاله : {authorName}</span>}
            </div>
          )}

          {/* Bottom Action Bar (Right: View Count, WhatsApp, Telegram, Like | Left: URL box + Copy Link button) */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 p-0">
            {/* Right side of bar: View Count + WhatsApp, Telegram, Like */}
            <div className="flex items-center gap-2">
              {viewCount !== undefined && viewCount !== null && viewCount !== '' && (
                <div className="flex h-10 items-center gap-1.5 rounded-xl bg-zinc-100/70 px-3.5 text-xs font-bold text-zinc-600 tabular-nums">
                  <Eye className="size-4 text-zinc-400" />
                  <span>{toPersianDigits(viewCount)} بازدید شده</span>
                </div>
              )}

              <a
                href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`${title} - ${shareUrl}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="اشتراک‌گذاری در واتساپ"
                className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-zinc-100/70 transition hover:bg-zinc-200/70 active:scale-95"
              >
                <ICWhatsApp className="size-5" />
              </a>

              <a
                href={`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(title)}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="اشتراک‌گذاری در تلگرام"
                className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-zinc-100/70 transition hover:bg-zinc-200/70 active:scale-95"
              >
                <ICTelegram className="size-5" />
              </a>

              <ArticleFavoriteButton
                articleId={articleId}
                articleSlug={articleSlug}
                title={title}
                summary={summary || ''}
                imageUrl={imageUrl || ''}
                dateStr={publishedDate}
              />
            </div>

            {/* Left side of bar: Red URL box dashed + Copy Link button */}
            {displayShortLink && (
              <div className="flex items-center gap-2">
                <div
                  dir="ltr"
                  className="flex h-10 items-center rounded-xl border border-dashed border-red-400/80 bg-red-50/40 px-3 text-xs font-bold text-red-600 tabular-nums select-all"
                >
                  {displayShortLink.replace(/^https?:\/\//, '')}
                </div>

                <button
                  type="button"
                  onClick={handleCopyLink}
                  aria-label="کپی لینک"
                  className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-zinc-100/70 text-zinc-700 transition hover:bg-zinc-200/70 active:scale-95"
                >
                  {copied ? <Check className="size-4 text-emerald-600" /> : <Copy className="size-4" />}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
