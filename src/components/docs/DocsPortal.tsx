'use client';

import Image from 'next/image';
import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Code2,
  Edit3,
  Eye,
  EyeOff,
  FileCode2,
  FileText,
  KeyRound,
  Lock,
  LogOut,
  Menu,
  Moon,
  Save,
  Search,
  Sun,
  X,
} from 'lucide-react';
import logo from '@/assets';
import type { DocSectionItem, FileDocDetail } from '@/lib/docs-loader';
import { MarkdownRenderer } from './MarkdownRenderer';

type Props = {
  initialNeedsSetup: boolean;
  envConfigured: boolean;
};

export function DocsPortal({ initialNeedsSetup, envConfigured }: Props) {
  const [needsSetup, setNeedsSetup] = useState(initialNeedsSetup);
  const [token, setToken] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [sections, setSections] = useState<DocSectionItem[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [docsError, setDocsError] = useState('');
  const [activeSlug, setActiveSlug] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);

  const [isEditing, setIsEditing] = useState(false);
  const [draftMarkdown, setDraftMarkdown] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  // Dedicated per-file view state
  const [selectedFilePath, setSelectedFilePath] = useState<string | null>(null);
  const [fileHistoryStack, setFileHistoryStack] = useState<string[]>([]);
  const [fileDoc, setFileDoc] = useState<FileDocDetail | null>(null);
  const [loadingFileDoc, setLoadingFileDoc] = useState(false);
  const [fileDocError, setFileDocError] = useState('');
  const [isEditingFile, setIsEditingFile] = useState(false);
  const [draftFileMarkdown, setDraftFileMarkdown] = useState('');
  const [savingFileEdit, setSavingFileEdit] = useState(false);
  const [saveFileMessage, setSaveFileMessage] = useState('');
  const [showSourceCode, setShowSourceCode] = useState(false);

  const syncUrlParams = useCallback(
    (sectionSlug: string, filePath: string | null, replace = false) => {
      if (typeof window === 'undefined') return;
      const params = new URLSearchParams();
      if (sectionSlug) params.set('section', sectionSlug);
      if (filePath) params.set('file', filePath);
      const nextUrl = `${window.location.pathname}${
        params.toString() ? `?${params.toString()}` : ''
      }`;
      if (replace) {
        window.history.replaceState({ sectionSlug, filePath }, '', nextUrl);
      } else {
        window.history.pushState({ sectionSlug, filePath }, '', nextUrl);
      }
    },
    [],
  );

  // Read initial URL params & handle browser Back/Forward
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const applyFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const urlSection = params.get('section');
      const urlFile = params.get('file');
      if (urlSection) setActiveSlug(urlSection);
      setSelectedFilePath(urlFile || null);
      setIsEditing(false);
      setIsEditingFile(false);
      setSaveMessage('');
      setSaveFileMessage('');
    };

    applyFromUrl();
    window.addEventListener('popstate', applyFromUrl);
    return () => window.removeEventListener('popstate', applyFromUrl);
  }, []);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    const loadSections = async () => {
      setLoadingDocs(true);
      setDocsError('');
      try {
        const res = await fetch('/api/docs-content', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        const data = (await res.json()) as {
          sections?: DocSectionItem[];
          error?: string;
        };

        if (res.status === 401) {
          if (!cancelled) {
            setToken(null);
            setAuthError(data.error || 'نشست منقضی شد؛ لطفاً دوباره وارد شوید.');
          }
          return;
        }

        if (!res.ok) {
          throw new Error(data.error || 'خطا در دریافت مستندات');
        }

        if (!cancelled) {
          const list = Array.isArray(data.sections) ? data.sections : [];
          setSections(list);
          if (list.length > 0) {
            setActiveSlug((prev) =>
              list.some((item) => item.slug === prev) ? prev : list[0].slug,
            );
          }
        }
      } catch (err) {
        if (!cancelled) {
          setDocsError(
            err instanceof Error ? err.message : 'دریافت مستندات ناموفق بود.',
          );
        }
      } finally {
        if (!cancelled) setLoadingDocs(false);
      }
    };

    void loadSections();
    return () => {
      cancelled = true;
    };
  }, [token]);

  // Load selected file walkthrough when selectedFilePath changes
  useEffect(() => {
    if (!token || !selectedFilePath) {
      setFileDoc(null);
      setFileDocError('');
      return;
    }

    let cancelled = false;
    const loadFile = async () => {
      setLoadingFileDoc(true);
      setFileDocError('');
      setIsEditingFile(false);
      setSaveFileMessage('');
      setShowSourceCode(false);
      try {
        const res = await fetch(
          `/api/docs-files?path=${encodeURIComponent(selectedFilePath)}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        );
        const data = (await res.json()) as {
          fileDoc?: FileDocDetail;
          error?: string;
        };

        if (res.status === 401) {
          if (!cancelled) {
            setToken(null);
            setAuthError(data.error || 'نشست منقضی شد؛ لطفاً دوباره وارد شوید.');
          }
          return;
        }

        if (!res.ok || !data.fileDoc) {
          throw new Error(data.error || 'خطا در دریافت توضیحات فایل');
        }

        if (!cancelled) {
          setFileDoc(data.fileDoc);
        }
      } catch (err) {
        if (!cancelled) {
          setFileDocError(
            err instanceof Error
              ? err.message
              : 'بارگذاری جزئیات فایل ناموفق بود.',
          );
        }
      } finally {
        if (!cancelled) setLoadingFileDoc(false);
      }
    };

    void loadFile();
    return () => {
      cancelled = true;
    };
  }, [token, selectedFilePath]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setAuthError('لطفاً رمز عبور را وارد کنید.');
      return;
    }

    setAuthLoading(true);
    setAuthError('');
    try {
      const res = await fetch('/api/docs-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: needsSetup ? 'setup' : 'login',
          password,
        }),
      });

      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        if (res.status === 409) {
          setNeedsSetup(false);
        }
        setAuthError(data.error || 'ورود ناموفق بود.');
        return;
      }

      setNeedsSetup(false);
      setPassword('');
      setToken(data.token);
    } catch {
      setAuthError('ارتباط با سرور محلی برقرار نشد.');
    } finally {
      setAuthLoading(false);
    }
  };

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sections;
    return sections.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q) ||
        s.fileName.toLowerCase().includes(q) ||
        s.body.toLowerCase().includes(q),
    );
  }, [sections, searchQuery]);

  const groupedSections = useMemo(() => {
    const map = new Map<string, DocSectionItem[]>();
    for (const item of filteredSections) {
      const list = map.get(item.category) ?? [];
      list.push(item);
      map.set(item.category, list);
    }
    return Array.from(map.entries());
  }, [filteredSections]);

  const activeIndex = sections.findIndex((s) => s.slug === activeSlug);
  const activeSection = activeIndex >= 0 ? sections[activeIndex] : sections[0];
  const prevSection = activeIndex > 0 ? sections[activeIndex - 1] : null;
  const nextSection =
    activeIndex >= 0 && activeIndex < sections.length - 1
      ? sections[activeIndex + 1]
      : null;

  const handleSelectSection = (slug: string) => {
    setActiveSlug(slug);
    setSelectedFilePath(null);
    setFileHistoryStack([]);
    setIsEditing(false);
    setIsEditingFile(false);
    setSaveMessage('');
    setSaveFileMessage('');
    setMobileMenuOpen(false);
    syncUrlParams(slug, null);
  };

  const handleOpenFile = (filePath: string) => {
    if (selectedFilePath && selectedFilePath !== filePath) {
      setFileHistoryStack((prev) => [...prev, selectedFilePath]);
    }
    setSelectedFilePath(filePath);
    setIsEditing(false);
    setIsEditingFile(false);
    setSaveFileMessage('');
    setMobileMenuOpen(false);
    syncUrlParams(activeSection?.slug || activeSlug, filePath);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleBackFromFile = () => {
    if (fileHistoryStack.length > 0) {
      const prevFile = fileHistoryStack[fileHistoryStack.length - 1];
      setFileHistoryStack((prev) => prev.slice(0, -1));
      setSelectedFilePath(prevFile);
      syncUrlParams(activeSection?.slug || activeSlug, prevFile);
      return;
    }
    setSelectedFilePath(null);
    setIsEditingFile(false);
    setSaveFileMessage('');
    syncUrlParams(activeSection?.slug || activeSlug, null);
  };

  const handleStartEdit = () => {
    if (!activeSection) return;
    setDraftMarkdown(activeSection.rawMarkdown);
    setSaveMessage('');
    setIsEditing(true);
  };

  const handleSaveEdit = async () => {
    if (!activeSection || !token) return;
    setSavingEdit(true);
    setSaveMessage('');
    try {
      const res = await fetch(
        `/api/docs-content/${encodeURIComponent(activeSection.slug)}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ rawMarkdown: draftMarkdown }),
        },
      );
      const data = (await res.json()) as {
        section?: DocSectionItem;
        error?: string;
      };
      if (!res.ok || !data.section) {
        setSaveMessage(data.error || 'خطا در ذخیره فایل بخش.');
        return;
      }

      setSections((prev) =>
        prev.map((item) =>
          item.slug === data.section!.slug ? data.section! : item,
        ),
      );
      setIsEditing(false);
      setSaveMessage('تغییرات با موفقیت در فایل بخش ذخیره شد.');
    } catch {
      setSaveMessage('خطا در ذخیره تغییرات.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleStartFileEdit = () => {
    if (!fileDoc) return;
    setDraftFileMarkdown(fileDoc.rawMarkdown);
    setSaveFileMessage('');
    setIsEditingFile(true);
  };

  const handleSaveFileEdit = async () => {
    if (!fileDoc || !token) return;
    setSavingFileEdit(true);
    setSaveFileMessage('');
    try {
      const res = await fetch('/api/docs-files', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          path: fileDoc.filePath,
          rawMarkdown: draftFileMarkdown,
        }),
      });
      const data = (await res.json()) as {
        fileDoc?: FileDocDetail;
        error?: string;
      };
      if (!res.ok || !data.fileDoc) {
        setSaveFileMessage(data.error || 'خطا در ذخیره مستند فایل.');
        return;
      }

      setFileDoc(data.fileDoc);
      setIsEditingFile(false);
      setSaveFileMessage(
        `مستند اختصاصی فایل با موفقیت در ${data.fileDoc.docFilePath} ذخیره شد.`,
      );
    } catch {
      setSaveFileMessage('خطا در ذخیره تغییرات فایل.');
    } finally {
      setSavingFileEdit(false);
    }
  };

  if (!token) {
    return (
      <div
        dir="rtl"
        className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-teal-950 px-4 py-12 relative overflow-hidden"
      >
        {/* Background glow effect */}
        <div className="absolute -top-40 -right-40 size-96 rounded-full bg-teal-500/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-40 -left-40 size-96 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />

        <div className="w-full max-w-md rounded-3xl border border-slate-700/80 bg-slate-900/90 p-8 shadow-2xl backdrop-blur-xl relative z-10 text-slate-100">
          <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-teal-500 via-emerald-400 to-cyan-500 rounded-t-3xl" />

          <div className="mb-6 flex items-center gap-4">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-teal-500/10 text-teal-400 border border-teal-500/20 shadow-inner">
              {needsSetup ? (
                <KeyRound className="size-7" />
              ) : (
                <Lock className="size-7" />
              )}
            </div>
            <div>
              <span className="inline-block mb-1 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-teal-500/10 text-teal-400 border border-teal-500/20">
                پرتال امنیت مستندات
              </span>
              <h1 className="text-xl font-black text-white tracking-tight">
                {needsSetup
                  ? 'تنظیم رمز عبور مستندات'
                  : 'مستندات فنی سفرنامه ۲۴ '}
              </h1>
            </div>
          </div>

          <p className="mb-6 text-sm leading-7 text-slate-300">
            {needsSetup
              ? 'برای محافظت از مستندات بخش‌بندی‌شده پروژه در محیط لوکال، یک رمز عبور اولیه انتخاب کنید. این رمز به‌صورت هش‌شده فقط در سیستم لوکال ذخیره می‌شود.'
              : envConfigured
                ? 'رمز عبور تعریف‌شده در متغیر محیطی DOCS_ACCESS_PASSWORD را وارد کنید.'
                : 'برای مشاهده راهنمای پوشه‌ها، کامپوننت‌های فرانت‌اند و معماری پروژه، رمز عبور مستندات را وارد کنید.'}
          </p>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="docs-password"
                className="mb-1.5 block text-xs font-bold text-slate-300"
              >
                رمز عبور امنیتی
              </label>
              <div className="relative">
                <input
                  id="docs-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    needsSetup
                      ? 'حداقل ۴ کاراکتر انتخاب کنید'
                      : 'رمز عبور مستندات را وارد کنید'
                  }
                  autoComplete="current-password"
                  className="h-12 w-full rounded-xl border border-slate-700 bg-slate-800/80 pr-3.5 pl-11 text-sm text-white placeholder-slate-500 outline-none transition-all focus:border-teal-500 focus:bg-slate-800 focus:ring-2 focus:ring-teal-500/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'مخفی کردن رمز' : 'نمایش رمز'}
                  className="absolute left-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
            </div>

            {authError && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-300 flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-rose-400"></span>
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="flex h-12 w-full items-center justify-center rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 px-4 text-sm font-bold text-white shadow-lg shadow-teal-900/40 transition-all hover:from-teal-500 hover:to-emerald-500 hover:shadow-teal-900/60 disabled:opacity-60"
            >
              {authLoading
                ? 'در حال بررسی...'
                : needsSetup
                  ? 'ثبت رمز و ورود به مستندات'
                  : 'ورود به مستندات'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
            <span>مخصوص محیط توسعه (Development)</span>
            <span className="font-mono text-teal-400 font-bold">v1.0 Secure</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      dir="rtl"
      className={`min-h-screen transition-colors duration-200 ${
        isDarkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
      }`}
    >
      {/* Top Bar */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur transition-colors ${
          isDarkMode
            ? 'border-slate-800 bg-slate-900/95 text-slate-100'
            : 'border-slate-200 bg-white/95 text-slate-900'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 lg:px-8">
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="باز کردن فهرست بخش‌ها"
              className={`flex size-10 items-center justify-center rounded-lg border lg:hidden transition-colors ${
                isDarkMode
                  ? 'border-slate-700 bg-slate-800 text-slate-200'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              {mobileMenuOpen ? (
                <X className="size-5" />
              ) : (
                <Menu className="size-5" />
              )}
            </button>
            <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
              <Image
                src={logo}
                alt="لوگوی سفرنامه ۲۴ "
                width={36}
                height={36}
                className="size-9 object-contain"
              />
              <span
                className={`text-base font-extrabold ${
                  isDarkMode ? 'text-white' : 'text-slate-900'
                }`}
              >
                مستندات فنی سفرنامه ۲۴ 
              </span>
            </div>
          </div>

          <div className="relative hidden max-w-md flex-1 sm:block">
            <Search className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="جستجو در بخش‌ها، فایل‌ها یا کامپوننت‌ها..."
              className={`h-10 w-full rounded-xl border pr-9 pl-3 text-sm outline-none transition-colors ${
                isDarkMode
                  ? 'border-slate-700 bg-slate-800 text-white placeholder-slate-400 focus:border-teal-500'
                  : 'border-slate-200 bg-slate-50 text-slate-900 placeholder-slate-400 focus:border-teal-600'
              }`}
            />
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsDarkMode((prev) => !prev)}
              aria-label="تغییر حالت تم (روشن / تاریک)"
              className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
                isDarkMode
                  ? 'border-slate-700 bg-slate-800 text-amber-400 hover:bg-slate-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {isDarkMode ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setToken(null);
                setSections([]);
                setSelectedFilePath(null);
                setFileDoc(null);
                setIsEditing(false);
                setIsEditingFile(false);
              }}
              className={`flex h-10 items-center gap-2 whitespace-nowrap shrink-0 rounded-xl border px-4 text-xs font-bold transition-colors ${
                isDarkMode
                  ? 'border-slate-700 bg-slate-800 text-slate-200 hover:border-slate-600 hover:bg-slate-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <LogOut className="size-4" />
              <span>خروج</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1440px] gap-8 px-4 py-6 lg:px-8">
        {/* Right Sidebar (Sections Navigation) */}
        <aside
          className={`${
            mobileMenuOpen ? 'block' : 'hidden'
          } fixed inset-x-4 top-20 z-20 max-h-[calc(100vh-6rem)] rounded-2xl border shadow-lg lg:static lg:block lg:w-72 lg:shrink-0 lg:self-start lg:sticky lg:top-20 lg:shadow-none overflow-hidden transition-colors ${
            isDarkMode
              ? 'border-slate-800 bg-slate-900 text-slate-100'
              : 'border-slate-200 bg-white text-slate-900'
          }`}
        >
          <div
            className="max-h-[calc(100vh-7rem)] my-2 mx-1 overflow-y-auto p-3 custom-scrollbar rounded-xl"
            style={{ direction: 'ltr' }}
          >
            <div dir="rtl">
              <div className="mb-4 sm:hidden">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="جستجو در مستندات..."
                  className={`h-10 w-full rounded-xl border px-3 text-sm outline-none transition-colors ${
                    isDarkMode
                      ? 'border-slate-700 bg-slate-800 text-white placeholder-slate-400 focus:border-teal-500'
                      : 'border-slate-200 bg-slate-50 text-slate-900 placeholder-slate-400 focus:border-teal-600'
                  }`}
                />
              </div>

              {groupedSections.length === 0 ? (
                <p
                  className={`px-2 py-4 text-xs ${
                    isDarkMode ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  بخشی مطابق با جستجوی شما یافت نشد.
                </p>
              ) : (
                <nav aria-label="فهرست بخش‌های مستندات" className="space-y-6">
                  {(() => {
                    let globalIndex = 0;
                    return groupedSections.map(([category, items]) => (
                      <div key={category} className="space-y-2">
                        <div
                          className={`flex items-center gap-2 px-2.5 py-1.5 text-xs font-black rounded-lg border shadow-2xs ${
                            isDarkMode
                              ? 'text-teal-400 bg-teal-950/70 border-teal-900'
                              : 'text-teal-700 bg-teal-50/90 border-teal-100'
                          }`}
                        >
                          <span className="size-1.5 rounded-full bg-teal-500 animate-pulse"></span>
                          <span className="truncate">{category}</span>
                        </div>
                        <ul className="space-y-1.5">
                          {items.map((item) => {
                            globalIndex++;
                            const itemNum = String(globalIndex).padStart(2, '0');
                            const isActive = activeSection?.slug === item.slug;
                            return (
                              <li key={item.slug}>
                                <button
                                  type="button"
                                  onClick={() => handleSelectSection(item.slug)}
                                  className={`group flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-right text-sm transition-all duration-200 ${
                                    isActive
                                      ? isDarkMode
                                        ? 'bg-teal-950/80 text-teal-200 border border-teal-800/80 shadow-sm font-bold'
                                        : 'bg-gradient-to-l from-teal-50 to-emerald-50 text-teal-950 border border-teal-200/90 shadow-sm font-bold'
                                      : isDarkMode
                                        ? 'font-medium text-slate-300 hover:bg-slate-800/80 hover:text-white border border-transparent hover:border-slate-700/60'
                                        : 'font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-950 border border-transparent hover:border-slate-200/60'
                                  }`}
                                >
                                  <div className="flex items-center gap-3 min-w-0">
                                    <span
                                      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-black transition-colors ${
                                        isActive
                                          ? 'bg-teal-600 text-white shadow-xs'
                                          : 'bg-slate-100 text-slate-500 group-hover:bg-teal-100 group-hover:text-teal-800'
                                      }`}
                                    >
                                      {itemNum}
                                    </span>
                                    <span className="truncate">{item.title}</span>
                                  </div>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ));
                  })()}
                </nav>
              )}
            </div>
          </div>
        </aside>

        {/* Main Documentation Content */}
        <main className="min-w-0 flex-1">
          {selectedFilePath ? (
            <article
              className={`rounded-2xl border p-6 lg:p-8 shadow-sm transition-colors ${
                isDarkMode
                  ? 'border-slate-800 bg-slate-900 text-slate-100'
                  : 'border-slate-200/90 bg-white text-slate-900'
              }`}
            >
              {/* Top Back Bar & Actions */}
              <div
                className={`mb-6 flex flex-wrap items-center justify-between gap-3 border-b pb-4 ${
                  isDarkMode ? 'border-slate-800' : 'border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleBackFromFile}
                    className={`flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border px-3 text-xs font-bold transition-colors ${
                      isDarkMode
                        ? 'border-teal-800 bg-teal-950/60 text-white hover:bg-teal-900/60'
                        : 'border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100'
                    }`}
                  >
                    <ArrowRight className="size-4" />
                    <span>
                      {fileHistoryStack.length > 0
                        ? 'بازگشت به فایل قبلی'
                        : `بازگشت به ${activeSection?.title || 'بخش قبلی'}`}
                    </span>
                  </button>

                  <div
                    className={`flex flex-wrap items-center gap-1.5 text-xs ${
                      isDarkMode ? 'text-white' : 'text-slate-500'
                    }`}
                  >
                    <span>مستندات</span>
                    {activeSection && (
                      <>
                        <span>/</span>
                        <button
                          type="button"
                          onClick={() => handleSelectSection(activeSection.slug)}
                          className={`transition-colors ${
                            isDarkMode
                              ? 'text-white hover:text-teal-300'
                              : 'hover:text-teal-700'
                          }`}
                        >
                          {activeSection.title}
                        </button>
                      </>
                    )}
                    <span>/</span>
                    <span
                      dir="ltr"
                      className={`font-mono font-bold ${
                        isDarkMode ? 'text-white' : 'text-slate-800'
                      }`}
                    >
                      {selectedFilePath}
                    </span>
                  </div>
                </div>

                {fileDoc &&
                  (!isEditingFile ? (
                    <button
                      type="button"
                      onClick={handleStartFileEdit}
                      className={`flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border px-3 text-xs font-bold transition-colors ${
                        isDarkMode
                          ? 'border-slate-700 bg-slate-800 text-white hover:border-teal-500/50 hover:bg-slate-700 hover:text-teal-300'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-600/40 hover:bg-teal-50 hover:text-teal-800'
                      }`}
                    >
                      <Edit3 className="size-3.5" />
                      <span>
                        {fileDoc.hasCustomDoc
                          ? 'ویرایش مستند این فایل'
                          : 'تکمیل و ذخیره مستند فایل'}
                      </span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsEditingFile(false)}
                        className={`h-9 rounded-lg border px-3 text-xs font-bold ${
                          isDarkMode
                            ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                            : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                        }`}
                      >
                        انصراف
                      </button>
                      <button
                        type="button"
                        disabled={savingFileEdit}
                        onClick={handleSaveFileEdit}
                        className="flex h-9 items-center gap-1.5 rounded-lg bg-teal-700 px-4 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-60"
                      >
                        <Save className="size-3.5" />
                        <span>
                          {savingFileEdit ? 'در حال ذخیره...' : 'ذخیره مستند فایل'}
                        </span>
                      </button>
                    </div>
                  ))}
              </div>

              {saveFileMessage && (
                <div
                  className={`mb-4 rounded-xl border px-4 py-2.5 text-xs font-semibold ${
                    isDarkMode
                      ? 'border-teal-800/80 bg-teal-950/60 text-white'
                      : 'border-teal-200 bg-teal-50 text-teal-800'
                  }`}
                >
                  {saveFileMessage}
                </div>
              )}

              {loadingFileDoc ? (
                <div className="space-y-4 py-4">
                  <div className="h-7 w-1/2 animate-pulse rounded-lg bg-slate-200" />
                  <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
                  <div className="h-4 w-5/6 animate-pulse rounded bg-slate-100" />
                  <div className="h-40 w-full animate-pulse rounded-xl bg-slate-100" />
                </div>
              ) : fileDocError ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm font-semibold text-rose-700">
                  {fileDocError}
                </div>
              ) : fileDoc ? (
                <>
                  {/* File Tech Metadata Banner */}
                  <div
                    className={`mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-xs shadow-2xs ${
                      isDarkMode
                        ? 'border-teal-900 bg-teal-950/40 text-slate-200'
                        : 'border-teal-100 bg-gradient-to-l from-teal-50/60 via-slate-50/90 to-emerald-50/45 text-slate-900'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <span
                        dir="ltr"
                        className={`inline-flex items-center gap-1.5 font-mono font-bold ${
                          isDarkMode ? 'text-white' : 'text-slate-900'
                        }`}
                      >
                        <FileCode2 className={`size-4 ${isDarkMode ? 'text-teal-400' : 'text-teal-700'}`} />
                        {fileDoc.filePath}
                      </span>
                      <span className={isDarkMode ? 'text-slate-600' : 'text-slate-300'}>|</span>
                      <span className={`font-semibold ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                        {fileDoc.analysis.lineCount} خط کد
                      </span>
                      <span className={isDarkMode ? 'text-slate-600' : 'text-slate-300'}>|</span>
                      <span className={`font-semibold ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                        {fileDoc.analysis.isClientComponent
                          ? 'اجرا در کلاینت (use client)'
                          : 'اجرا در سرور / ماژول اشتراکی'}
                      </span>
                    </div>

                    <span
                      className={`rounded-lg px-3 py-1 text-[11px] font-extrabold shadow-2xs ${
                        fileDoc.hasCustomDoc
                          ? 'bg-teal-600 text-white'
                          : 'bg-amber-100 text-amber-900 border border-amber-200'
                      }`}
                    >
                      {fileDoc.hasCustomDoc
                        ? 'مستند تفصیلی بخش‌به‌بخش'
                        : 'تحلیل خودکار ساختار کد'}
                    </span>
                  </div>

                  {isEditingFile ? (
                    <div className="space-y-3">
                      <p className="text-xs text-slate-500">
                        ویرایش و ذخیره در فایل اختصاصی{' '}
                        <code dir="ltr" className="font-mono text-teal-800">
                          {fileDoc.docFilePath}
                        </code>
                      </p>
                      <textarea
                        dir="rtl"
                        rows={24}
                        value={draftFileMarkdown}
                        onChange={(e) => setDraftFileMarkdown(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-slate-50 p-4 font-mono text-xs leading-7 text-slate-900 outline-none focus:border-teal-600 focus:bg-white"
                      />
                    </div>
                  ) : (
                    <MarkdownRenderer
                      markdown={fileDoc.body}
                      headings={fileDoc.headings}
                      onFileClick={handleOpenFile}
                      isDarkMode={isDarkMode}
                    />
                  )}

                  {/* Collapsible Actual Source Code Inspector */}
                  <div
                    className={`mt-8 rounded-xl border transition-colors ${
                      isDarkMode ? 'border-slate-800 bg-slate-900/80 text-slate-200' : 'border-slate-200 bg-slate-50/70 text-slate-800'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setShowSourceCode((prev) => !prev)}
                      className={`flex w-full items-center justify-between px-4 py-3 text-xs font-bold rounded-xl transition-colors ${
                        isDarkMode ? 'text-slate-200 hover:bg-slate-800/80' : 'text-slate-800 hover:bg-slate-100/80'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Code2 className={`size-4 ${isDarkMode ? 'text-teal-400' : 'text-teal-700'}`} />
                        <span>
                          مشاهده سورس کد کامل فایل ({fileDoc.analysis.lineCount} خط)
                        </span>
                      </span>
                      {showSourceCode ? (
                        <ChevronUp className="size-4 text-slate-500" />
                      ) : (
                        <ChevronDown className="size-4 text-slate-500" />
                      )}
                    </button>

                    {showSourceCode && (
                      <div className={`border-t p-4 ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                        <pre
                          dir="ltr"
                          className="max-h-[34rem] overflow-auto rounded-xl bg-slate-900 p-4 font-mono text-xs leading-6 text-slate-100"
                        >
                          <code>
                            {fileDoc.sourceCode
                              .split(/\r?\n/)
                              .map((lineText, idx) => `${String(idx + 1).padStart(3, ' ')} | ${lineText}`)
                              .join('\n')}
                          </code>
                        </pre>
                      </div>
                    )}
                  </div>
                </>
              ) : null}

              {/* Bottom Back Action */}
              <div className="mt-8 border-t border-slate-200 pt-5">
                <button
                  type="button"
                  onClick={handleBackFromFile}
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 text-xs font-bold text-slate-700 transition-colors hover:border-teal-500/50 hover:bg-teal-50 hover:text-teal-800"
                >
                  <ArrowRight className="size-4" />
                  <span>
                    {fileHistoryStack.length > 0
                      ? 'بازگشت به فایل قبلی'
                      : `بازگشت به صفحه ${activeSection?.title || 'مستندات بخش'}`}
                  </span>
                </button>
              </div>
            </article>
          ) : loadingDocs ? (
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
              <div className="h-7 w-1/2 animate-pulse rounded-lg bg-slate-200" />
              <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
              <div className="h-4 w-5/6 animate-pulse rounded bg-slate-100" />
              <div className="h-40 w-full animate-pulse rounded-xl bg-slate-100" />
            </div>
          ) : docsError ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm font-semibold text-rose-700">
              {docsError}
            </div>
          ) : !activeSection ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-600">
              فایلی در مسیر <code dir="ltr">docs/sections/</code> پیدا نشد.
            </div>
          ) : (
            <article
              className={`rounded-2xl border p-6 lg:p-8 shadow-sm transition-colors ${
                isDarkMode
                  ? 'border-slate-800 bg-slate-900 text-slate-100'
                  : 'border-slate-200/90 bg-white text-slate-900'
              }`}
            >
              {/* Breadcrumb & Section File Meta */}
              <div
                className={`mb-6 flex flex-wrap items-center justify-between gap-3 border-b pb-4 ${
                  isDarkMode ? 'border-slate-800' : 'border-slate-200'
                }`}
              >
                <div
                  className={`flex flex-wrap items-center gap-2 text-xs ${
                    isDarkMode ? 'text-white' : 'text-slate-500'
                  }`}
                >
                  <span>مستندات</span>
                  <span>/</span>
                  <span className={isDarkMode ? 'text-white' : undefined}>
                    {activeSection.category}
                  </span>
                  <span>/</span>
                  <span
                    className={`font-bold ${
                      isDarkMode ? 'text-white' : 'text-slate-800'
                    }`}
                  >
                    {activeSection.title}
                  </span>
                  <span
                    className={`mx-1 ${
                      isDarkMode ? 'text-slate-400' : 'text-slate-300'
                    }`}
                  >
                    ·
                  </span>
                  <span
                    dir="ltr"
                    className={`inline-flex items-center gap-1 font-mono text-xs ${
                      isDarkMode ? 'text-white' : 'text-teal-800'
                    }`}
                  >
                    <FileText
                      className={`size-3.5 ${
                        isDarkMode ? 'text-teal-400' : 'text-teal-800'
                      }`}
                    />
                    {activeSection.filePath}
                  </span>
                </div>

                {!isEditing ? (
                  <button
                    type="button"
                    onClick={handleStartEdit}
                    className={`flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border px-3 text-xs font-bold transition-colors ${
                      isDarkMode
                        ? 'border-slate-700 bg-slate-800 text-white hover:border-teal-500/50 hover:bg-slate-700 hover:text-teal-300'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-600/40 hover:bg-teal-50 hover:text-teal-800'
                    }`}
                  >
                    <Edit3 className="size-3.5" />
                    <span>ویرایش این بخش</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-600 hover:bg-slate-50"
                    >
                      انصراف
                    </button>
                    <button
                      type="button"
                      disabled={savingEdit}
                      onClick={handleSaveEdit}
                      className="flex h-9 items-center gap-1.5 rounded-lg bg-teal-700 px-4 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-60"
                    >
                      <Save className="size-3.5" />
                      <span>{savingEdit ? 'در حال ذخیره...' : 'ذخیره فایل'}</span>
                    </button>
                  </div>
                )}
              </div>

              {saveMessage && (
                <div
                  className={`mb-4 rounded-xl border px-4 py-2.5 text-xs font-semibold ${
                    isDarkMode
                      ? 'border-teal-800/80 bg-teal-950/60 text-white'
                      : 'border-teal-200 bg-teal-50 text-teal-800'
                  }`}
                >
                  {saveMessage}
                </div>
              )}

              {!isEditing && (
                <div
                  className={`mb-4 rounded-xl border px-4 py-2.5 text-xs transition-colors ${
                    isDarkMode
                      ? 'border-teal-800/60 bg-teal-950/40 text-white'
                      : 'border-teal-200/70 bg-teal-50/50 text-teal-900'
                  }`}
                >
                  نکته: با کلیک روی نام هر فایل (مثل{' '}
                  <button
                    type="button"
                    dir="ltr"
                    onClick={() => handleOpenFile('src/app/(landing)/layout.tsx')}
                    className={`font-mono font-bold underline ${
                      isDarkMode
                        ? 'text-white decoration-teal-400 hover:text-teal-200'
                        : 'text-teal-900 decoration-teal-500/60 hover:text-teal-700'
                    }`}
                  >
                    src/app/(landing)/layout.tsx
                  </button>
                  ) می‌توانید وارد صفحه توضیحات بخش‌به‌بخش و کد آن فایل شوید.
                </div>
              )}

              {isEditing ? (
                <div className="space-y-3">
                  <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                    ویرایش مستقیم فایل{' '}
                    <code dir="ltr" className={`font-mono ${isDarkMode ? 'text-teal-300' : 'text-teal-800'}`}>
                      {activeSection.filePath}
                    </code>
                  </p>
                  <textarea
                    dir="rtl"
                    rows={22}
                    value={draftMarkdown}
                    onChange={(e) => setDraftMarkdown(e.target.value)}
                    className={`w-full rounded-xl border p-4 font-mono text-xs leading-7 outline-none ${
                      isDarkMode
                        ? 'border-slate-700 bg-slate-800 text-slate-100 focus:border-teal-500 focus:bg-slate-900'
                        : 'border-slate-300 bg-slate-50 text-slate-900 focus:border-teal-600 focus:bg-white'
                    }`}
                  />
                </div>
              ) : (
                <MarkdownRenderer
                  markdown={activeSection.body}
                  headings={activeSection.headings}
                  onFileClick={handleOpenFile}
                  isDarkMode={isDarkMode}
                />
              )}

              {/* Prev / Next Section Navigation */}
              <div
                className={`mt-10 grid gap-3 border-t pt-6 sm:grid-cols-2 ${
                  isDarkMode ? 'border-slate-800' : 'border-slate-200'
                }`}
              >
                {prevSection ? (
                  <button
                    type="button"
                    onClick={() => handleSelectSection(prevSection.slug)}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-right transition-colors ${
                      isDarkMode
                        ? 'border-slate-800 bg-slate-800/60 hover:border-teal-500/50 hover:bg-slate-800'
                        : 'border-slate-200 bg-slate-50/70 hover:border-teal-500/50 hover:bg-teal-50/50'
                    }`}
                  >
                    <div>
                      <div
                        className={`text-xs ${
                          isDarkMode ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        بخش قبلی
                      </div>
                      <div
                        className={`mt-0.5 text-sm font-bold ${
                          isDarkMode ? 'text-white' : 'text-slate-800'
                        }`}
                      >
                        {prevSection.title}
                      </div>
                    </div>
                    <ChevronRight className="size-4 shrink-0 text-slate-400" />
                  </button>
                ) : (
                  <div />
                )}

                {nextSection && (
                  <button
                    type="button"
                    onClick={() => handleSelectSection(nextSection.slug)}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-right transition-colors ${
                      isDarkMode
                        ? 'border-slate-800 bg-slate-800/60 hover:border-teal-500/50 hover:bg-slate-800'
                        : 'border-slate-200 bg-slate-50/70 hover:border-teal-500/50 hover:bg-teal-50/50'
                    }`}
                  >
                    <ChevronLeft className="size-4 shrink-0 text-slate-400" />
                    <div className="text-left">
                      <div
                        className={`text-xs ${
                          isDarkMode ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        بخش بعدی
                      </div>
                      <div
                        className={`mt-0.5 text-sm font-bold ${
                          isDarkMode ? 'text-white' : 'text-slate-800'
                        }`}
                      >
                        {nextSection.title}
                      </div>
                    </div>
                  </button>
                )}
              </div>
            </article>
          )}
        </main>
      </div>
    </div>
  );
}
