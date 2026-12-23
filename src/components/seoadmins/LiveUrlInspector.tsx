'use client';

import { useState } from 'react';
import { Globe, Play } from 'lucide-react';
import type { ProbeResult } from '@/types/seoadmins';
import { VERDICT_LABELS, toFaNum } from './formatters';

type Props = {
  onLatestProbe?: (probe: ProbeResult) => void;
};

const QUICK_ROUTES = [
  '/',
  '/hotel/tehran',
  '/hotel/pirooz',
  '/blog',
  '/blog-sitemap.xml',
  '/sitemap.xml',
  '/images-sitemap.xml',
  '/robots.txt',
];

export default function LiveUrlInspector({ onLatestProbe }: Props) {
  const [pathInput, setPathInput] = useState('/hotel/tehran');
  const [hostInput, setHostInput] = useState('safarnameh24.com');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ProbeResult | null>(null);
  const [error, setError] = useState('');

  const runProbe = async (targetPath?: string, targetHost?: string) => {
    const p = targetPath ?? pathInput;
    const h = targetHost ?? hostInput;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(
        `/api/seoadmins/probe?path=${encodeURIComponent(p)}&host=${encodeURIComponent(h)}`,
      );
      if (!res.ok) throw new Error('خطا در بررسی آدرس');
      const data = (await res.json()) as ProbeResult;
      setResult(data);
      onLatestProbe?.(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطای ارتباط با سرور');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="mb-4">
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <Globe className="h-4 w-4 text-blue-600" />
          <span>ابزار تست زنده URL و هدرهای سئو</span>
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          بررسی لحظه‌ای کد HTTP، ریدایرکت ۳۰۸، تگ Canonical، Hreflang، اسکیماهای صفحه و X-Robots-Tag در دو میزبان
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          type="text"
          dir="ltr"
          value={pathInput}
          onChange={(e) => setPathInput(e.target.value)}
          placeholder="/hotel/tehran"
          className="flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
        />
        <select
          dir="ltr"
          value={hostInput}
          onChange={(e) => setHostInput(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-slate-900 focus:outline-none"
        >
          <option value="safarnameh24.com">safarnameh24.com (اصلی)</option>
          <option value="dev.safarnameh24.com">dev.safarnameh24.com (تستی)</option>
        </select>
        <button
          type="button"
          disabled={loading}
          onClick={() => runProbe()}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
        >
          <Play className="h-3.5 w-3.5" />
          <span>{loading ? 'در حال بررسی...' : 'اجرای تست'}</span>
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-[11px] text-slate-500">مسیرهای سریع:</span>
        {QUICK_ROUTES.map((route) => (
          <button
            key={route}
            type="button"
            dir="ltr"
            onClick={() => {
              setPathInput(route);
              runProbe(route, hostInput);
            }}
            className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-200"
          >
            {route}
          </button>
        ))}
      </div>

      {error && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {result && (
        <div className="mt-5 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono font-bold text-slate-900" dir="ltr">
                HTTP {result.status}
              </span>
              <span className="text-slate-300">·</span>
              <span className={`font-bold ${VERDICT_LABELS[result.verdict]?.colorClass || 'text-slate-800'}`}>
                {VERDICT_LABELS[result.verdict]?.label || result.verdict}
              </span>
              <span className="text-slate-300">·</span>
              <span className="text-slate-700">{result.notes}</span>
            </div>
            <span className="text-slate-500">{toFaNum(result.latencyMs)} میلی‌ثانیه</span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            <div>
              <span className="font-semibold text-slate-700">عنوان صفحه (Title): </span>
              <span className="text-slate-600">{result.title || '—'}</span>
            </div>
            <div>
              <span className="font-semibold text-slate-700">X-Robots-Tag: </span>
              <code dir="ltr" className="text-slate-700">
                {result.xRobotsTag || 'ندارد (قابل ایندکس)'}
              </code>
            </div>
            <div>
              <span className="font-semibold text-slate-700">Meta Robots: </span>
              <code dir="ltr" className="text-slate-700">
                {result.metaRobots || '—'}
              </code>
            </div>
            <div>
              <span className="font-semibold text-slate-700">Canonical: </span>
              <code dir="ltr" className="break-all text-slate-700">
                {result.canonical || '—'}
              </code>
            </div>
            {result.location && (
              <div className="md:col-span-2">
                <span className="font-semibold text-slate-700">مقصد ریدایرکت: </span>
                <code dir="ltr" className="break-all text-blue-700">
                  {result.location}
                </code>
              </div>
            )}
          </div>

          {result.hreflangs.length > 0 && (
            <div>
              <span className="font-semibold text-slate-700">تگ‌های Hreflang: </span>
              <div className="mt-1 flex flex-wrap gap-2">
                {result.hreflangs.map((item) => (
                  <code key={item} dir="ltr" className="rounded bg-white px-2 py-0.5 text-[11px] text-emerald-700">
                    {item}
                  </code>
                ))}
              </div>
            </div>
          )}

          {result.schemaTypes.length > 0 && (
            <div>
              <span className="font-semibold text-slate-700">اسکیماهای JSON-LD شناسایی‌شده: </span>
              <span className="font-mono text-slate-700" dir="ltr">
                {result.schemaTypes.join(' · ')}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
