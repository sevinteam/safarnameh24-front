'use client';

import { useState } from 'react';
import { Search } from 'lucide-react';
import type { CityCoverageRow, HotelSampleSeoRow } from '@/types/seoadmins';
import { toFaNum } from './formatters';

type Props = {
  cities: CityCoverageRow[];
  sampledHotels: HotelSampleSeoRow[];
};

export default function SeoCoverageTables({ cities, sampledHotels }: Props) {
  const [view, setView] = useState<'cities' | 'hotels'>('cities');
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
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجوی نام شهر، هتل یا اسلاگ..."
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-3 pr-9 text-xs text-slate-900 focus:border-slate-400 focus:outline-none"
          />
        </div>
      </div>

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
        ) : (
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
        )}
      </div>
    </div>
  );
}
