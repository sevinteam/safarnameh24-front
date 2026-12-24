'use client';

import { Activity, AlertTriangle, BookOpen, Building2, CheckCircle2, Globe, Lock, ShieldCheck } from 'lucide-react';
import type { SeoAuditReport } from '@/types/seoadmins';
import { toFaNum } from './formatters';

type Props = {
  summary: SeoAuditReport['summary'];
  domainChecks: SeoAuditReport['domainChecks'];
};

export default function SeoKpiCards({ summary, domainChecks }: Props) {
  const kpis = [
    {
      label: 'امتیاز سلامت سئو',
      value: `${toFaNum(summary.healthScore)} از ۱۰۰`,
      detail: `${toFaNum(summary.passCount)} مورد تاییدشده · ${toFaNum(summary.warningCount)} هشدار`,
      icon: Activity,
      tone: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'پوشش شهرها و هتل‌ها',
      value: `${toFaNum(summary.totalHotels)} هتل`,
      detail: `در ${toFaNum(summary.totalCities)} شهر · ${toFaNum(summary.configuredCitySeoCount)} شهر دارای سئوی اختصاصی`,
      icon: Building2,
      tone: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'سئو و محتوای وبلاگ',
      value:
        summary.totalBlogArticles > 0
          ? `${toFaNum(summary.blogArticlesWithSeo)} از ${toFaNum(summary.totalBlogArticles)} مقاله`
          : 'در انتظار مقاله',
      detail: `/blog: ${summary.blogHomeSeoConfigured ? 'متصل به جنگو' : 'پیش‌فرض'} · ${toFaNum(summary.blogStorySlidesCount)} استوری (${toFaNum(summary.blogStoryLinkedHotelsCount)} هتل متصل)`,
      icon: BookOpen,
      tone: summary.blogHomeSeoConfigured ? 'bg-violet-50 text-violet-600' : 'bg-amber-50 text-amber-600',
    },
    {
      label: 'کمبودها و خلاءهای شناسایی‌شده',
      value: `${toFaNum(summary.totalGapsCount)} شاخص`,
      detail: `${toFaNum(summary.criticalGapsCount)} مورد نیازمند اقدام بحرانی`,
      icon: AlertTriangle,
      tone: summary.criticalGapsCount > 0 ? 'bg-amber-50 text-amber-600' : 'bg-slate-100 text-slate-600',
    },
    {
      label: 'سلامت داده و متادیتا',
      value: `${toFaNum(summary.sampledHotelsWithSeo)} از ${toFaNum(summary.sampledHotelsCount)} هتل`,
      detail: `${toFaNum(summary.hotelsMissingImage)} بدون تصویر · ${toFaNum(summary.nonPersianHotels)} نام غیرفارسی`,
      icon: CheckCircle2,
      tone: 'bg-indigo-50 text-indigo-600',
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="flex items-start justify-between rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="space-y-1">
                <p className="text-xs font-medium text-slate-500">{item.label}</p>
                <p className="text-xl font-extrabold text-slate-900">{item.value}</p>
                <p className="text-xs text-slate-500">{item.detail}</p>
              </div>
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${item.tone}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* نوار وضعیت دامنه‌ها و سایت‌مپ‌ها */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-xs">
        <div className="flex flex-wrap items-center gap-5">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-emerald-600" />
            <span className="font-semibold text-slate-800">zarvantrip.com:</span>
            <span className={domainChecks.prodIndexable ? 'font-medium text-emerald-700' : 'font-medium text-red-600'}>
              {domainChecks.prodIndexable ? 'قابل ایندکس (سالم)' : 'نیازمند بررسی'}
            </span>
          </div>

          <span className="text-slate-300" aria-hidden="true">|</span>

          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-amber-600" />
            <span className="font-semibold text-slate-800">dev.zarvantrip.com:</span>
            <span className={domainChecks.devNoIndexHeader ? 'font-medium text-emerald-700' : 'font-medium text-red-600'}>
              {domainChecks.devNoIndexHeader ? 'ایزوله‌شده با noindex' : 'خطر ایندکس تکراری'}
            </span>
          </div>

          <span className="text-slate-300" aria-hidden="true">|</span>

          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-blue-600" />
            <span className="font-semibold text-slate-800">robots.txt هوشمند:</span>
            <span className="font-medium text-slate-700">فعال در هر دو میزبان</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-slate-600">
          <span>سایت‌مپ شهر: <strong>{toFaNum(domainChecks.citySitemapCount)}</strong></span>
          <span>·</span>
          <span>هتل: <strong>{toFaNum(domainChecks.hotelSitemapCount)}</strong></span>
          <span>·</span>
          <span>وبلاگ: <strong>{toFaNum(domainChecks.blogSitemapCount)}</strong></span>
          <span>·</span>
          <span>تصاویر: <strong>{toFaNum(domainChecks.imagesSitemapCount)}</strong></span>
          <span>·</span>
          <span>صفحات: <strong>{toFaNum(domainChecks.pagesSitemapCount)}</strong></span>
        </div>
      </div>
    </div>
  );
}
