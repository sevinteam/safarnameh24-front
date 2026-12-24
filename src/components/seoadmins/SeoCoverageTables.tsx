'use client';

import { useState } from 'react';
import { Search } from 'lucide-react';
import type {
  BlogArticleSeoRow,
  CityCoverageRow,
  HotelSampleSeoRow,
  SeoAuditReport,
} from '@/types/seoadmins';
import { toFaNum } from './formatters';

type Props = {
  cities: CityCoverageRow[];
  sampledHotels: HotelSampleSeoRow[];
  blogArticles: BlogArticleSeoRow[];
  summary?: SeoAuditReport['summary'];
};

export default function SeoCoverageTables({
  cities,
  sampledHotels,
  blogArticles,
  summary,
}: Props) {
  const [view, setView] = useState<'cities' | 'hotels' | 'blog'>('cities');
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();

  const filteredCities = cities.filter(
    (c) => !q || c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q),
  );

  const filteredHotels = sampledHotels.filter(
    (h) =>
      !q ||
      h.name.toLowerCase().includes(q) ||
      h.slug.toLowerCase().includes(q) ||
      h.cityName.toLowerCase().includes(q),
  );

  const filteredBlogArticles = blogArticles.filter(
    (b) =>
      !q ||
      b.title.toLowerCase().includes(q) ||
      b.slug.toLowerCase().includes(q) ||
      b.categoryTitle.toLowerCase().includes(q),
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setView('cities')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
              view === 'cities' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            پوشش شهرها ({toFaNum(cities.length)})
          </button>
          <button
            type="button"
            onClick={() => setView('hotels')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
              view === 'hotels' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            نمونه متادیتای هتل‌ها ({toFaNum(sampledHotels.length)})
          </button>
          <button
            type="button"
            onClick={() => setView('blog')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
              view === 'blog' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            مقالات وبلاگ ({toFaNum(blogArticles.length)})
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجوی نام شهر، هتل، مقاله یا اسلاگ..."
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-3 pr-9 text-xs text-slate-900 focus:border-slate-400 focus:outline-none"
          />
        </div>
      </div>

      {view === 'blog' && summary && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs">
            <p className="text-slate-500">سئوی صفحه اصلی مجله (/blog)</p>
            <p
              className={`mt-1 text-sm font-bold ${
                summary.blogHomeSeoConfigured ? 'text-emerald-700' : 'text-amber-600'
              }`}
            >
              {summary.blogHomeSeoConfigured ? 'متصل به BlogSEOMeta جنگو' : 'متادیتای پیش‌فرض فرانت'}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs">
            <p className="text-slate-500">پوشش متادیتای مقالات</p>
            <p className="mt-1 text-sm font-bold text-slate-900">
              {toFaNum(summary.blogArticlesWithSeo)} از {toFaNum(summary.totalBlogArticles)} مقاله
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {toFaNum(summary.blogArticlesMissingImage)} بدون تصویر · {toFaNum(summary.blogArticlesNoIndex)} NoIndex
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs">
            <p className="text-slate-500">استوری‌های فعال وبلاگ</p>
            <p className="mt-1 text-sm font-bold text-slate-900">
              {toFaNum(summary.blogStorySlidesCount)} اسلاید در {toFaNum(summary.blogStoryCategoriesCount)} دسته
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {toFaNum(summary.blogStoryVideoSlidesCount)} استوری ویدیویی
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs">
            <p className="text-slate-500">لینک‌سازی استوری به هتل‌ها</p>
            <p className="mt-1 text-sm font-bold text-slate-900">
              {toFaNum(summary.blogStoryLinkedHotelsCount)} استوری متصل به هتل
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">شمارش بازدید ادمین: فعال</p>
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        {view === 'cities' ? (
          <table className="w-full text-right text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">شهر</th>
                <th className="px-4 py-3 font-semibold">اسلاگ</th>
                <th className="px-4 py-3 font-semibold">تعداد هتل</th>
                <th className="px-4 py-3 font-semibold">منبع سئو</th>
                <th className="px-4 py-3 font-semibold">Title</th>
                <th className="px-4 py-3 font-semibold">Meta Desc</th>
                <th className="px-4 py-3 font-semibold">OG Image</th>
                <th className="px-4 py-3 font-semibold">FAQ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCities.map((c) => (
                <tr key={c.slug} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-bold text-slate-900">{c.name}</td>
                  <td className="px-4 py-3 font-mono text-slate-600" dir="ltr">
                    /hotel/{c.slug}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-800">{toFaNum(c.hotelsCount)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        c.backendSeoStatus === 'configured'
                          ? 'font-semibold text-emerald-700'
                          : c.backendSeoStatus === 'noindex'
                            ? 'font-semibold text-red-600'
                            : 'font-medium text-blue-700'
                      }
                    >
                      {c.backendSeoStatus === 'configured'
                        ? 'بک‌اند'
                        : c.backendSeoStatus === 'noindex'
                          ? 'Noindex'
                          : 'Fallback'}
                    </span>
                  </td>
                  <td className="px-4 py-3">{c.hasTitleTag ? '✓' : '—'}</td>
                  <td className="px-4 py-3">{c.hasDescription ? '✓' : '—'}</td>
                  <td className="px-4 py-3">{c.hasOgImage ? '✓' : '—'}</td>
                  <td className="px-4 py-3">{c.hasFaqs ? '✓' : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : view === 'hotels' ? (
          <table className="w-full text-right text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">نام هتل</th>
                <th className="px-4 py-3 font-semibold">شهر</th>
                <th className="px-4 py-3 font-semibold">ستاره</th>
                <th className="px-4 py-3 font-semibold">نام فارسی</th>
                <th className="px-4 py-3 font-semibold">اندپوینت سئو</th>
                <th className="px-4 py-3 font-semibold">Title</th>
                <th className="px-4 py-3 font-semibold">Meta Desc</th>
                <th className="px-4 py-3 font-semibold">Canonical</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredHotels.map((h) => (
                <tr key={`${h.citySlug}/${h.slug}`} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-bold text-slate-900">{h.name}</td>
                  <td className="px-4 py-3 text-slate-600">{h.cityName}</td>
                  <td className="px-4 py-3 text-slate-700">
                    {h.stars > 0 ? `${toFaNum(h.stars)} ستاره` : 'سایر'}
                  </td>
                  <td className="px-4 py-3">
                    <span className={h.hasPersianName ? 'text-emerald-700' : 'font-semibold text-red-600'}>
                      {h.hasPersianName ? 'دارد' : 'خیر'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={h.hasSeoEndpoint ? 'text-emerald-700' : 'text-amber-600'}>
                      {h.hasSeoEndpoint ? 'ثبت‌شده' : 'Fallback'}
                    </span>
                  </td>
                  <td className="px-4 py-3">{h.hasTitleTag ? '✓' : '—'}</td>
                  <td className="px-4 py-3">{h.hasDescription ? '✓' : '—'}</td>
                  <td className="px-4 py-3">{h.hasCanonical ? '✓' : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="w-full text-right text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">عنوان مقاله</th>
                <th className="px-4 py-3 font-semibold">دسته</th>
                <th className="px-4 py-3 font-semibold">سئوی جنگو</th>
                <th className="px-4 py-3 font-semibold">Title</th>
                <th className="px-4 py-3 font-semibold">Desc</th>
                <th className="px-4 py-3 font-semibold">کلمه کلیدی</th>
                <th className="px-4 py-3 font-semibold">تصویر/OG</th>
                <th className="px-4 py-3 font-semibold">FAQ</th>
                <th className="px-4 py-3 font-semibold">اسکیما</th>
                <th className="px-4 py-3 font-semibold">ایندکس</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredBlogArticles.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-slate-500">
                    هنوز مقاله منتشرشده‌ای از بک‌اند وبلاگ دریافت نشده است. پس از ثبت مقاله با وضعیت «منتشر شده» در پنل جنگو، آمار سئوی آن اینجا نمایش داده می‌شود.
                  </td>
                </tr>
              ) : (
                filteredBlogArticles.map((b) => (
                  <tr key={b.slug} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-slate-900">
                      <a href={b.url} target="_blank" rel="noopener noreferrer" className="hover:text-blue-600">
                        {b.title}
                      </a>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{b.categoryTitle}</td>
                    <td className="px-4 py-3">
                      <span className={b.hasSeoMeta ? 'font-semibold text-emerald-700' : 'text-amber-600'}>
                        {b.hasSeoMeta ? 'ثبت‌شده' : 'پیش‌فرض'}
                      </span>
                    </td>
                    <td className="px-4 py-3">{b.hasTitleTag ? '✓' : '—'}</td>
                    <td className="px-4 py-3">{b.hasDescription ? '✓' : '—'}</td>
                    <td className="px-4 py-3">{b.hasFocusKeyword ? '✓' : '—'}</td>
                    <td className="px-4 py-3">{b.hasImage ? '✓' : '—'}</td>
                    <td className="px-4 py-3">{b.hasFaqSchema ? '✓' : '—'}</td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-600" dir="ltr">
                      {b.schemaType}
                    </td>
                    <td className="px-4 py-3">
                      <span className={b.noIndex ? 'font-semibold text-red-600' : 'font-medium text-emerald-700'}>
                        {b.noIndex ? 'NoIndex' : 'فعال'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
