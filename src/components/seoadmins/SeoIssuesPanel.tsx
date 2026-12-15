'use client';

import { useState } from 'react';
import { AlertCircle, CheckCircle2, FileCode2, ShieldAlert } from 'lucide-react';
import type { ProbeResult, SeoAuditIssue } from '@/types/seoadmins';
import { VERDICT_LABELS, toFaNum } from './formatters';

type Props = {
  issues: SeoAuditIssue[];
  slugProbes: ProbeResult[];
  role: 'employer' | 'developer';
};

export default function SeoIssuesPanel({ issues, slugProbes, role }: Props) {
  const [filter, setFilter] = useState<'all' | 'pass' | 'warning' | 'critical'>('all');

  const filteredIssues = issues.filter((i) => (filter === 'all' ? true : i.severity === filter));

  return (
    <div className="space-y-6">
      {/* جدول نتیجه پروب خودکار مسیرهای کلیدی */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="text-sm font-bold text-slate-900">نتیجه بررسی زنده مسیرهای کلیدی و اسلاگ‌های انگلیسی</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            تست خودکار رفتار سرور روی دامنه اصلی، دامنه تستی dev و ریدایرکت اسلاگ‌های تک‌بخشی
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">مسیر</th>
                <th className="px-4 py-3 font-semibold">دامنه (Host)</th>
                <th className="px-4 py-3 font-semibold">کد HTTP</th>
                <th className="px-4 py-3 font-semibold">وضعیت</th>
                <th className="px-4 py-3 font-semibold">توضیحات / مقصد</th>
                <th className="px-4 py-3 font-semibold">زمان</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {slugProbes.map((p, idx) => {
                const v = VERDICT_LABELS[p.verdict] || { label: p.verdict, colorClass: 'text-slate-700' };
                return (
                  <tr key={`${p.host}-${p.path}-${idx}`} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono font-semibold text-slate-900" dir="ltr">
                      {p.path}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-600" dir="ltr">
                      {p.host}
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-slate-800" dir="ltr">
                      {p.status}
                    </td>
                    <td className={`px-4 py-3 font-semibold ${v.colorClass}`}>{v.label}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {p.location ? (
                        <span>
                          ریدایرکت به <code dir="ltr" className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-800">{p.location}</code>
                        </span>
                      ) : (
                        p.notes
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-500">{toFaNum(p.latencyMs)} ms</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* لیست گزارش دوگانه مشکلات و موارد تاییدشده */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">چک‌لیست مشکلات و موارد اصلاح‌شده سئو</h3>
            <p className="text-xs text-slate-500">
              {role === 'employer'
                ? 'شرح کاربردی و تاثیر مستقیم بر فروش و رتبه‌بندی گوگل'
                : 'جزئیات فنی پیاده‌سازی، فایل‌های درگیر و آدرس‌های هدف'}
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {[
              { key: 'all', label: `همه (${toFaNum(issues.length)})` },
              { key: 'pass', label: 'تاییدشده' },
              { key: 'warning', label: 'هشدار' },
              { key: 'critical', label: 'بحرانی' },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setFilter(item.key as 'all' | 'pass' | 'warning' | 'critical')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  filter === item.key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {filteredIssues.map((issue) => {
            const Icon =
              issue.severity === 'pass'
                ? CheckCircle2
                : issue.severity === 'warning'
                  ? AlertCircle
                  : ShieldAlert;
            const iconColor =
              issue.severity === 'pass'
                ? 'text-emerald-600'
                : issue.severity === 'warning'
                  ? 'text-amber-600'
                  : 'text-red-600';

            return (
              <div key={issue.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-3">
                    <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconColor}`} />
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">
                        {role === 'employer' ? issue.employerTitle : issue.devTitle}
                      </h4>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>{issue.metricLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {issue.fixStatus === 'fixed'
                            ? 'رفع‌شده'
                            : issue.fixStatus === 'action_needed'
                              ? 'نیازمند اقدام'
                              : 'تحت پایش'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {role === 'employer' ? (
                  <div className="mt-3 space-y-1.5 pr-8 text-xs leading-6 text-slate-700">
                    <p>{issue.employerSummary}</p>
                    <p className="text-slate-500">
                      <strong className="text-slate-800">تاثیر تجاری:</strong> {issue.employerImpact}
                    </p>
                  </div>
                ) : (
                  <div className="mt-3 space-y-2 pr-8 text-xs leading-6 text-slate-700">
                    <p>{issue.devDetails}</p>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                      <FileCode2 className="h-3.5 w-3.5 text-slate-400" />
                      {issue.filePaths.map((fp) => (
                        <code key={fp} dir="ltr" className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-800">
                          {fp}
                        </code>
                      ))}
                    </div>
                    {issue.affectedUrls.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                        <span>URLهای نمونه:</span>
                        {issue.affectedUrls.map((u) => (
                          <code key={u} dir="ltr" className="rounded bg-slate-50 px-1.5 py-0.5 text-slate-700">
                            {u}
                          </code>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
