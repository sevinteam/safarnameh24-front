'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  Search,
  XCircle,
} from 'lucide-react';
import type { SeoGapItem } from '@/types/seoadmins';
import { toFaNum } from './formatters';

type Props = {
  gaps: SeoGapItem[];
  role: 'employer' | 'developer';
};

const CATEGORY_LABELS: Record<SeoGapItem['category'], string> = {
  technical: 'فنی و ساختار',
  content: 'محتوا و تصاویر',
  schema: 'اسکیما و سایت‌مپ',
  crawl_budget: 'بودجه خزش',
  performance: 'سرعت و وب‌وایتالز',
};

const PRIORITY_LABELS: Record<SeoGapItem['priority'], string> = {
  critical: 'حیاتی (Critical)',
  high: 'بالا (High)',
  medium: 'متوسط (Medium)',
};

export default function SeoGapsPanel({ gaps, role }: Props) {
  const [priorityFilter, setPriorityFilter] = useState<'all' | SeoGapItem['priority']>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | SeoGapItem['category']>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set([gaps[0]?.id, gaps[3]?.id].filter(Boolean)));
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const q = searchQuery.trim().toLowerCase();

  const filtered = gaps.filter((g) => {
    if (priorityFilter !== 'all' && g.priority !== priorityFilter) return false;
    if (categoryFilter !== 'all' && g.category !== categoryFilter) return false;
    if (
      q &&
      !g.title.toLowerCase().includes(q) &&
      !g.whatIsMissing.toLowerCase().includes(q) &&
      !(g.fileTarget || '').toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  const toggleItem = (id: string) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCopy = async (id: string, snippet: string) => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              ماتریس تحلیل عمیق خلاءها و کمبودهای سئو ({toFaNum(gaps.length)} شاخص)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              بررسی دقیق مواردی که در سایت وجود ندارند یا ناقص‌اند به همراه دلیل اهمیت و راهکار فنی
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="جستجو در کمبودها یا نام فایل..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-3 pr-9 text-xs text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {[
              { key: 'all', label: 'همه اولویت‌ها' },
              { key: 'critical', label: 'حیاتی' },
              { key: 'high', label: 'بالا' },
              { key: 'medium', label: 'متوسط' },
            ].map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => setPriorityFilter(p.key as 'all' | SeoGapItem['priority'])}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  priorityFilter === p.key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {[
              { key: 'all', label: 'همه دسته‌ها' },
              { key: 'technical', label: 'فنی' },
              { key: 'content', label: 'محتوا' },
              { key: 'schema', label: 'اسکیما' },
              { key: 'crawl_budget', label: 'خزش' },
              { key: 'performance', label: 'سرعت' },
            ].map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => setCategoryFilter(c.key as 'all' | SeoGapItem['category'])}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  categoryFilter === c.key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
        {filtered.map((gap) => {
          const isOpen = openIds.has(gap.id);
          const Icon =
            gap.status === 'optimized'
              ? CheckCircle2
              : gap.status === 'incomplete'
                ? AlertTriangle
                : XCircle;
          const iconColor =
            gap.status === 'optimized'
              ? 'text-emerald-600'
              : gap.status === 'incomplete'
                ? 'text-amber-600'
                : 'text-red-600';

          return (
            <div key={gap.id} className="p-5">
              <button
                type="button"
                onClick={() => toggleItem(gap.id)}
                className="flex w-full items-start justify-between gap-3 text-right"
              >
                <div className="flex items-start gap-3">
                  <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconColor}`} />
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{gap.title}</h3>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span>{CATEGORY_LABELS[gap.category]}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-slate-700">{PRIORITY_LABELS[gap.priority]}</span>
                      <span aria-hidden="true">·</span>
                      <span className={iconColor}>
                        {gap.status === 'optimized'
                          ? 'تکمیل‌شده'
                          : gap.status === 'incomplete'
                            ? 'ناقص'
                            : 'موجود نیست'}
                      </span>
                    </div>
                  </div>
                </div>
                <span className="mt-1 text-slate-400">
                  {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </span>
              </button>

              {isOpen && (
                <div className="mt-4 space-y-3 border-t border-slate-100 pt-4 pr-8 text-xs leading-6 text-slate-700">
                  <div>
                    <span className="font-bold text-slate-900">چه چیزی کم است / وضعیت فعلی: </span>
                    <span>{gap.whatIsMissing}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-900">چرا برای سئو مهم است: </span>
                    <span>{gap.whyItMatters}</span>
                  </div>

                  {role === 'developer' && (
                    <>
                      <div>
                        <span className="font-bold text-slate-900">راهکار و اقدام فنی: </span>
                        <span>{gap.howToFix}</span>
                      </div>

                      {gap.fileTarget && (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-slate-900">فایل هدف:</span>
                          <code dir="ltr" className="rounded bg-slate-100 px-2 py-0.5 text-slate-800">
                            {gap.fileTarget}
                          </code>
                        </div>
                      )}

                      {gap.affectedUrls && gap.affectedUrls.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-slate-900">آدرس‌های مرتبط:</span>
                          {gap.affectedUrls.map((u) => (
                            <code key={u} dir="ltr" className="rounded bg-slate-50 px-2 py-0.5 text-slate-700">
                              {u}
                            </code>
                          ))}
                        </div>
                      )}

                      {gap.codeSnippet && (
                        <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-950 text-slate-100">
                          <div className="flex items-center justify-between border-b border-slate-800 px-3 py-1.5 text-[11px] text-slate-400">
                            <span className="flex items-center gap-1.5">
                              <Code2 className="h-3.5 w-3.5" />
                              <span>نمونه کد اصلاح</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopy(gap.id, gap.codeSnippet!)}
                              className="flex items-center gap-1 text-slate-300 hover:text-white"
                            >
                              {copiedId === gap.id ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                                  <span>کپی شد</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" />
                                  <span>کپی کد</span>
                                </>
                              )}
                            </button>
                          </div>
                          <pre dir="ltr" className="overflow-x-auto p-3 text-[11px] leading-5">
                            <code>{gap.codeSnippet}</code>
                          </pre>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="p-8 text-center text-xs text-slate-500">
            موردی با فیلترهای انتخابی یافت نشد.
          </div>
        )}
      </div>
    </div>
  );
}
