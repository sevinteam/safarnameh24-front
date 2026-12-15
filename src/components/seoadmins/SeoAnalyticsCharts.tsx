'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { SeoAuditReport } from '@/types/seoadmins';
import { toFaNum } from './formatters';

type Props = {
  charts: SeoAuditReport['charts'];
};

const ISSUE_COLORS: Record<string, string> = {
  pass: '#10b981',
  warning: '#f59e0b',
  critical: '#ef4444',
};

export default function SeoAnalyticsCharts({ charts }: Props) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* نمودار ۱: توزیع هتل‌ها در شهرهای برتر */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4">
          <h3 className="text-sm font-bold text-slate-900">توزیع هتل‌ها در شهرهای پربازدید</h3>
          <p className="text-xs text-slate-500">تعداد هتل‌های فعال موجود در سایت‌مپ بر حسب شهر</p>
        </div>
        <div className="h-64 w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={charts.hotelsByCity} margin={{ top: 10, right: 12, left: -12, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="city" tick={{ fontSize: 11, fill: '#475569' }} interval={0} angle={-15} textAnchor="end" />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
              <Tooltip
                contentStyle={{ borderRadius: '10px', borderColor: '#e2e8f0', fontSize: '12px', direction: 'rtl' }}
                formatter={(val) => [`${toFaNum(Number(val ?? 0))} هتل`, 'تعداد']}
              />
              <Bar dataKey="count" name="تعداد هتل" fill="#2563eb" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* نمودار ۲: پوشش متادیتای سئوی شهرها */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4">
          <h3 className="text-sm font-bold text-slate-900">پوشش متادیتا و سئوی شهرها</h3>
          <p className="text-xs text-slate-500">مقایسه شهرهای تنظیم‌شده در بک‌اند با Fallback هوشمند</p>
        </div>
        <div className="h-64 w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={charts.seoCoverage} margin={{ top: 10, right: 12, left: -12, bottom: 16 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="metric" tick={{ fontSize: 11, fill: '#475569' }} interval={0} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
              <Tooltip
                contentStyle={{ borderRadius: '10px', borderColor: '#e2e8f0', fontSize: '12px', direction: 'rtl' }}
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Bar dataKey="configured" name="تنظیم‌شده در بک‌اند" stackId="a" fill="#10b981" />
              <Bar dataKey="fallback" name="پوشش خودکار سایت" stackId="a" fill="#3b82f6" />
              <Bar dataKey="missing" name="ناقص" stackId="a" fill="#ef4444" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* نمودار ۳: توزیع ستاره هتل‌ها */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4">
          <h3 className="text-sm font-bold text-slate-900">تفکیک هتل‌ها بر اساس ستاره</h3>
          <p className="text-xs text-slate-500">فراوانی هتل‌های ۵ تا ۲ ستاره و اقامتگاه‌ها در فهرست زنده</p>
        </div>
        <div className="h-64 w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={charts.hotelsByStars} margin={{ top: 10, right: 12, left: -12, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
              <Tooltip
                contentStyle={{ borderRadius: '10px', borderColor: '#e2e8f0', fontSize: '12px', direction: 'rtl' }}
                formatter={(val) => [`${toFaNum(Number(val ?? 0))} هتل`, 'تعداد']}
              />
              <Bar dataKey="count" name="تعداد" fill="#0f172a" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* نمودار ۴: وضعیت چک‌لیست سئو */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4">
          <h3 className="text-sm font-bold text-slate-900">وضعیت کلی چک‌لیست و ممیزی سئو</h3>
          <p className="text-xs text-slate-500">نسبت موارد تاییدشده به هشدارها و مشکلات بحرانی</p>
        </div>
        <div className="h-52 w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={charts.issuesBreakdown}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={48}
                outerRadius={78}
                paddingAngle={3}
              >
                {charts.issuesBreakdown.map((entry) => (
                  <Cell key={entry.key} fill={ISSUE_COLORS[entry.key] || '#94a3b8'} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ borderRadius: '10px', borderColor: '#e2e8f0', fontSize: '12px', direction: 'rtl' }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-5 text-xs text-slate-600">
          {charts.issuesBreakdown.map((item) => (
            <div key={item.key} className="flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: ISSUE_COLORS[item.key] || '#94a3b8' }}
              />
              <span>
                {item.name}: <strong>{toFaNum(item.value)}</strong>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
