'use client';

import { useState } from 'react';
import { Braces, Check, Copy, Download, ExternalLink, Lock, ShieldCheck } from 'lucide-react';
import type { ProbeResult, SeoAuditReport } from '@/types/seoadmins';
import { toFaNum } from './formatters';

type Props = {
  report: SeoAuditReport;
  latestProbe: ProbeResult | null;
  onRelock: () => void;
};

const ROBOTS_DISALLOW_RULES = [
  '/seoadmins',
  '/dashboard',
  '/payment',
  '/api',
  '/admin',
  '/admins',
  '/docs',
  '/review/',
  '/tourism-magazine',
  'sort=',
  'min-price=',
  'max-price=',
  'star=',
  'stars=',
  'price_range=',
  'facilities=',
  'residence-type=',
  'hotel-facilities=',
  'room-facilities=',
  'start-date=',
  'end-date=',
  'passengers=',
];

export default function DeveloperToolsHub({ report, latestProbe, onRelock }: Props) {
  const [simUrl, setSimUrl] = useState('/hotel/tehran?stars=5&price_range=10000000-20000000');
  const [schemaPath, setSchemaPath] = useState('/hotel/tehran');
  const [schemas, setSchemas] = useState<unknown[]>(latestProbe?.rawSchemas || []);
  const [schemaLoading, setSchemaLoading] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const matchedRule = ROBOTS_DISALLOW_RULES.find((rule) =>
    simUrl.toLowerCase().includes(rule.toLowerCase()),
  );

  const loadSchemasForPath = async () => {
    setSchemaLoading(true);
    try {
      const res = await fetch(
        `/api/seoadmins/probe?path=${encodeURIComponent(schemaPath)}&host=safarnameh24.com`,
      );
      if (res.ok) {
        const data = (await res.json()) as ProbeResult;
        setSchemas(data.rawSchemas || []);
      }
    } finally {
      setSchemaLoading(false);
    }
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const downloadJson = () => {
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `safarnameh24-seo-audit-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const buildMarkdownJira = () => {
    const openGaps = report.gaps.filter((g) => g.status !== 'optimized');
    return [
      '# safarnameh24 SEO Audit & Gap Backlog',
      `تاریخ گزارش: ${new Date(report.generatedAt).toLocaleString('fa-IR')}`,
      `امتیاز سلامت فعلی: ${report.summary.healthScore}/100`,
      '',
      '## تسک‌های اولویت‌دار باقی‌مانده',
      ...openGaps.map(
        (g) =>
          `### [${g.priority.toUpperCase()}] ${g.title}\n- **فایل هدف:** \`${g.fileTarget || '-'}\`\n- **مشکل:** ${g.whatIsMissing}\n- **راهکار:** ${g.howToFix}`,
      ),
    ].join('\n\n');
  };

  return (
    <div className="space-y-6">
      {/* نوار ابزار و قفل مجدد */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-4">
        <div>
          <h2 className="text-sm font-extrabold text-slate-900">جعبه ابزار تخصصی برنامه‌نویس</h2>
          <p className="text-xs text-slate-500">
            شبیه‌ساز قوانین خزش، استخراج اسکیماهای JSON-LD و خروجی مستقیم گزارش برای تسک‌های فنی
          </p>
        </div>

        <button
          type="button"
          onClick={onRelock}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          <Lock className="h-3.5 w-3.5" />
          <span>قفل مجدد پنل فنی</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* ۱. شبیه‌ساز قوانین Robots.txt */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>شبیه‌ساز قوانین Robots.txt و بودجه خزش</span>
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            تست تطابق آدرس و پارامترهای کوئری با قوانین فعلی src/app/robots.ts
          </p>

          <input
            type="text"
            dir="ltr"
            value={simUrl}
            onChange={(e) => setSimUrl(e.target.value)}
            className="mt-3 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
          />

          <div className="mt-3 flex flex-wrap gap-2">
            {[
              '/hotel/tehran',
              '/hotel/tehran?stars=5',
              '/hotel/mashhad?sort=price_asc',
              '/seoadmins',
            ].map((sample) => (
              <button
                key={sample}
                type="button"
                dir="ltr"
                onClick={() => setSimUrl(sample)}
                className="rounded-md bg-slate-100 px-2 py-1 text-[11px] text-slate-700 hover:bg-slate-200"
              >
                {sample}
              </button>
            ))}
          </div>

          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
            {matchedRule ? (
              <p className="font-medium text-amber-700">
                مسدود برای خزش (Disallow) — تطابق با الگوی:{' '}
                <code dir="ltr" className="rounded bg-white px-1.5 py-0.5 text-slate-900">
                  {matchedRule}
                </code>
              </p>
            ) : (
              <p className="font-medium text-emerald-700">
                مجاز برای خزش ربات گوگل (Allow)
              </p>
            )}
          </div>
        </div>

        {/* ۲. ابزار خروجی گزارش برای Jira / CI */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-bold text-slate-900">خروجی گزارش و تسک‌های فنی (JSON / Markdown)</h3>
          <p className="mt-1 text-xs text-slate-500">
            دریافت فایل JSON کامل ممیزی یا کپی فهرست تسک‌های کمبود سئو برای ثبت در Jira و مستندات
          </p>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={downloadJson}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Download className="h-4 w-4" />
              <span>دانلود JSON گزارش کامل</span>
            </button>

            <button
              type="button"
              onClick={() => copyText('md', buildMarkdownJira())}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              {copiedKey === 'md' ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
              <span>{copiedKey === 'md' ? 'کپی شد (Markdown)' : 'کپی تسک‌ها برای Jira / Markdown'}</span>
            </button>
          </div>

          <div className="mt-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
            محیط اجرا: <code dir="ltr" className="font-mono text-slate-800">{report.environment.nodeEnv}</code> · بک‌اند:{' '}
            <code dir="ltr" className="font-mono text-slate-800">{report.environment.backendUrl}</code>
          </div>
        </div>
      </div>

      {/* ۳. استخراج‌کننده و اعتبارسنج Schema JSON-LD */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Braces className="h-4 w-4 text-indigo-600" />
              <span>استخراج‌کننده و بازرسی Schema.org JSON-LD</span>
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              خواندن زنده داده‌های ساختاریافته صفحه برای بررسی در Google Rich Results Test
            </p>
          </div>

          <a
            href={`https://search.google.com/test/rich-results?url=${encodeURIComponent(
              `https://safarnameh24.com${schemaPath.startsWith('/') ? schemaPath : `/${schemaPath}`}`,
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>بازکردن در Google Rich Results Test</span>
          </a>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            dir="ltr"
            value={schemaPath}
            onChange={(e) => setSchemaPath(e.target.value)}
            placeholder="/hotel/tehran"
            className="flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
          />
          <button
            type="button"
            disabled={schemaLoading}
            onClick={loadSchemasForPath}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {schemaLoading ? 'در حال استخراج...' : 'استخراج JSON-LD'}
          </button>
          {schemas.length > 0 && (
            <button
              type="button"
              onClick={() => copyText('schema', JSON.stringify(schemas, null, 2))}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              {copiedKey === 'schema' ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedKey === 'schema' ? 'کپی شد' : 'کپی اسکیماها'}</span>
            </button>
          )}
        </div>

        <div className="mt-4">
          {schemas.length > 0 ? (
            <pre dir="ltr" className="max-h-72 overflow-auto rounded-lg bg-slate-950 p-4 text-[11px] leading-5 text-slate-100">
              <code>{JSON.stringify(schemas, null, 2)}</code>
            </pre>
          ) : (
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-4 text-xs text-slate-500">
              برای مشاهده بلوک‌های JSON-LD، مسیر دلخواه را وارد کرده و دکمه «استخراج JSON-LD» را بزنید (تعداد بلوک فعلی: {toFaNum(schemas.length)}).
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
