'use client';

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Briefcase,
  CheckCircle2,
  Code2,
  Globe,
  Lock,
  RefreshCw,
  Table2,
  Unlock,
  Wrench,
} from 'lucide-react';
import type { ProbeResult, SeoAuditReport } from '@/types/seoadmins';
import DeveloperGateModal from './DeveloperGateModal';
import SeoKpiCards from './SeoKpiCards';
import SeoAnalyticsCharts from './SeoAnalyticsCharts';
import SeoIssuesPanel from './SeoIssuesPanel';
import SeoGapsPanel from './SeoGapsPanel';
import SeoCoverageTables from './SeoCoverageTables';
import LiveUrlInspector from './LiveUrlInspector';
import DeveloperToolsHub from './DeveloperToolsHub';
import { formatFaTime, toFaNum } from './formatters';

type SectionKey = 'overview' | 'gaps' | 'issues' | 'coverage' | 'inspector' | 'devtools';

export default function SeoAdminsDashboard() {
  const [report, setReport] = useState<SeoAuditReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [role, setRole] = useState<'employer' | 'developer'>('employer');
  const [devUnlocked, setDevUnlocked] = useState(false);
  const [gateOpen, setGateOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<SectionKey>('overview');
  const [latestProbe, setLatestProbe] = useState<ProbeResult | null>(null);

  const loadAudit = async (forceRefresh = false) => {
    if (forceRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');

    try {
      const res = await fetch(`/api/seoadmins/audit${forceRefresh ? '?refresh=1' : ''}`);
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || 'خطا در دریافت اطلاعات آنالیز سئو');
      }
      const data = (await res.json()) as SeoAuditReport;
      setReport(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در برقراری ارتباط با سرور');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    const unlocked = sessionStorage.getItem('zarvan_dev_unlocked') === '1';
    setDevUnlocked(unlocked);
    loadAudit(false);
  }, []);

  const handleRoleSwitch = (nextRole: 'employer' | 'developer') => {
    if (nextRole === 'developer' && !devUnlocked) {
      setGateOpen(true);
      return;
    }
    setRole(nextRole);
  };

  const handleSectionSelect = (key: SectionKey) => {
    if (key === 'devtools' && !devUnlocked) {
      setGateOpen(true);
      return;
    }
    if (key === 'devtools') {
      setRole('developer');
    }
    setActiveSection(key);
  };

  const handleRelock = () => {
    sessionStorage.removeItem('zarvan_dev_unlocked');
    setDevUnlocked(false);
    setRole('employer');
    if (activeSection === 'devtools') setActiveSection('overview');
  };

  const navItems: Array<{ key: SectionKey; label: string; icon: typeof BarChart3; locked?: boolean }> = [
    { key: 'overview', label: 'نمای کلی و نمودارها', icon: BarChart3 },
    { key: 'gaps', label: 'کمبودها و خلاءهای سئو', icon: AlertTriangle },
    { key: 'issues', label: 'مشکلات و ریدایرکت‌ها', icon: CheckCircle2 },
    { key: 'coverage', label: 'پوشش شهرها، هتل‌ها و وبلاگ', icon: Table2 },
    { key: 'inspector', label: 'تست زنده URL', icon: Globe },
    { key: 'devtools', label: 'ابزارهای برنامه‌نویس', icon: Wrench, locked: !devUnlocked },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="flex min-h-screen flex-col lg:flex-row">
        {/* سایدبار مدیریت سئو */}
        <aside className="w-full shrink-0 border-b border-slate-200 bg-white lg:w-64 lg:border-b-0 lg:border-l">
          <div className="border-b border-slate-100 p-5">
            <h1 className="text-base font-extrabold text-slate-900">آنالیز سئو زروان تریپ</h1>
            <p className="mt-1 text-xs text-slate-500">پایش زنده سلامت، کمبودها و ایندکس</p>
          </div>

          <nav className="flex gap-1 overflow-x-auto p-3 lg:flex-col">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleSectionSelect(item.key)}
                  className={`flex items-center justify-between gap-2 whitespace-nowrap rounded-lg px-3.5 py-2.5 text-xs font-semibold transition ${
                    isActive
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.locked && <Lock className="h-3.5 w-3.5 opacity-70" />}
                </button>
              );
            })}
          </nav>

          {report && (
            <div className="hidden border-t border-slate-100 p-5 text-xs text-slate-500 lg:block">
              <p>آخرین بررسی: {formatFaTime(report.generatedAt)}</p>
              <p className="mt-1">مدت پردازش: {toFaNum(report.durationMs)} میلی‌ثانیه</p>
            </div>
          )}
        </aside>

        {/* محتوای اصلی */}
        <div className="flex-1">
          <header className="border-b border-slate-200 bg-white px-4 py-4 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  {navItems.find((i) => i.key === activeSection)?.label}
                </h2>
                <p className="text-xs text-slate-500">
                  {role === 'employer'
                    ? 'گزارش مدیریتی ساده و شفاف از وضعیت سئو و تاثیر بر فروش'
                    : 'نمای تخصصی برنامه‌نویس: مسیر فایل‌ها، کد اصلاحی و ابزارهای خطایابی'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => handleRoleSwitch('employer')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                      role === 'employer' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Briefcase className="h-3.5 w-3.5" />
                    <span>نمای کارفرما</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRoleSwitch('developer')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                      role === 'developer' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {devUnlocked ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                    <Code2 className="h-3.5 w-3.5" />
                    <span>پنل برنامه‌نویس</span>
                  </button>
                </div>

                {devUnlocked && (
                  <button
                    type="button"
                    onClick={handleRelock}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    قفل مجدد
                  </button>
                )}

                <button
                  type="button"
                  disabled={refreshing}
                  onClick={() => loadAudit(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                  <span>بروزرسانی زنده</span>
                </button>
              </div>
            </div>
          </header>

          <main className="p-4 sm:p-6">
            {loading ? (
              <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
                در حال دریافت داده‌های زنده سئو از سرور و سایت‌مپ‌ها...
              </div>
            ) : error ? (
              <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">
                {error}
              </div>
            ) : report ? (
              <div className="space-y-6">
                {activeSection === 'overview' && (
                  <>
                    <SeoKpiCards summary={report.summary} domainChecks={report.domainChecks} />
                    <SeoAnalyticsCharts charts={report.charts} />
                    <SeoGapsPanel gaps={report.gaps} role={role} />
                  </>
                )}

                {activeSection === 'gaps' && <SeoGapsPanel gaps={report.gaps} role={role} />}

                {activeSection === 'issues' && (
                  <SeoIssuesPanel issues={report.issues} slugProbes={report.slugProbes} role={role} />
                )}

                {activeSection === 'coverage' && (
                  <SeoCoverageTables
                    cities={report.cities}
                    sampledHotels={report.sampledHotels}
                    blogArticles={report.blogArticles}
                    summary={report.summary}
                  />
                )}

                {activeSection === 'inspector' && (
                  <LiveUrlInspector onLatestProbe={(probe) => setLatestProbe(probe)} />
                )}

                {activeSection === 'devtools' && devUnlocked && (
                  <DeveloperToolsHub report={report} latestProbe={latestProbe} onRelock={handleRelock} />
                )}
              </div>
            ) : null}
          </main>
        </div>
      </div>

      <DeveloperGateModal
        open={gateOpen}
        onClose={() => setGateOpen(false)}
        onUnlocked={() => {
          setDevUnlocked(true);
          setRole('developer');
          setGateOpen(false);
        }}
      />
    </div>
  );
}
