'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { TopBarConfig } from '@/components/landing/shared';
import { cn } from '@/utils/utils';
import {
  BookOpen,
  Building2,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileCheck2,
  ListChecks,
  Search,
  Tag,
} from 'lucide-react';
import {
  BOOKING_STEPS,
  HOTEL_GLOSSARY_TABLE,
  HOTEL_TYPES_TABLE,
  SEO_GUIDE_TABS,
  STAR_RATINGS_TABLE,
  SeoGuideTabId,
  ZRV_BENEFITS,
} from './constants';

const TAB_ICONS: Record<SeoGuideTabId, typeof Compass> = {
  overview: Compass,
  'booking-steps': ListChecks,
  'budget-smart': Tag,
  'hotel-types': Building2,
  'rules-support': FileCheck2,
  glossary: BookOpen,
};

export function HomeSeoGuide() {
  const [activeTab, setActiveTab] = useState<SeoGuideTabId>('overview');
  const [glossaryQuery, setGlossaryQuery] = useState('');
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollContainerRef.current?.scrollTo({ top: 0 });
  }, [activeTab]);

  const activeIndex = SEO_GUIDE_TABS.findIndex((t) => t.id === activeTab);
  const prevTab = activeIndex > 0 ? SEO_GUIDE_TABS[activeIndex - 1] : null;
  const nextTab =
    activeIndex < SEO_GUIDE_TABS.length - 1
      ? SEO_GUIDE_TABS[activeIndex + 1]
      : null;

  const filteredGlossary = useMemo(() => {
    const q = glossaryQuery.trim().toLowerCase();
    if (!q) return HOTEL_GLOSSARY_TABLE;
    return HOTEL_GLOSSARY_TABLE.filter(
      (row) =>
        row.term.toLowerCase().includes(q) ||
        row.meaning.toLowerCase().includes(q),
    );
  }, [glossaryQuery]);

  return (
    <section aria-labelledby="home-seo-guide-title">
      <TopBarConfig
        title={{
          type: 'double',
          first: 'راهنمای جامع',
          second: 'رزرو آنلاین هتل',
        }}
        subtitle="تمام نکات انتخاب اقامتگاه، مراحل رزرو، قوانین و اصطلاحات هتلداری در یک نگاه"
      />

      <div className="-mx-4 bg-white sm:px-0 xl:mx-0 xl:overflow-hidden xl:rounded-3xl xl:border xl:border-zinc-200/70">
        {/* نوار تب افقی برای موبایل و تبلت */}
        <div
          role="tablist"
          aria-label="بخش‌های راهنمای رزرو هتل"
          className="flex gap-2 overflow-x-auto border-b border-zinc-200/80 px-4 py-3 lg:hidden"
        >
          {SEO_GUIDE_TABS.map((tab) => {
            const Icon = TAB_ICONS[tab.id];
            const isActive = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`tab-mobile-${tab.id}`}
                aria-selected={isActive}
                aria-controls={`panel-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-cs08 font-bold transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-cs-dark-blue/30',
                  isActive
                    ? 'bg-cs-dark-blue text-white'
                    : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200/70 hover:text-zinc-900',
                )}
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                <span>{tab.shortTitle}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col lg:flex-row">
          {/* ستون ناوبری تب‌ها در دسکتاپ */}
          <aside className="hidden shrink-0 flex-col justify-between border-l border-zinc-200/70 bg-zinc-50/70 p-5 lg:flex lg:w-[290px] xl:w-[310px]">
            <div
              role="tablist"
              aria-orientation="vertical"
              aria-label="بخش‌های راهنمای رزرو هتل"
              className="flex flex-col gap-1.5"
            >
              {SEO_GUIDE_TABS.map((tab) => {
                const Icon = TAB_ICONS[tab.id];
                const isActive = tab.id === activeTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    id={`tab-desktop-${tab.id}`}
                    aria-selected={isActive}
                    aria-controls={`panel-${tab.id}`}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      'group flex min-h-[46px] w-full items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-right transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-cs-dark-blue/30',
                      isActive
                        ? 'bg-cs-dark-blue text-white'
                        : 'text-zinc-700 hover:bg-white hover:text-zinc-950',
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={cn(
                          'text-xs font-bold tabular-nums',
                          isActive ? 'text-white/70' : 'text-zinc-400',
                        )}
                      >
                        {tab.indexLabel}.
                      </span>
                      <span className="truncate whitespace-nowrap text-cs08 font-bold">
                        {tab.shortTitle}
                      </span>
                    </span>
                    <Icon
                      aria-hidden="true"
                      className={cn(
                        'size-4 shrink-0 transition-colors',
                        isActive
                          ? 'text-white'
                          : 'text-zinc-400 group-hover:text-zinc-700',
                      )}
                    />
                  </button>
                );
              })}
            </div>

            {/* دسترسی سریع به صفحات کلیدی برای کاربر و سئو */}
            <div className="mt-6 border-t border-zinc-200/80 pt-4">
              <p className="mb-2.5 text-cs75 font-bold text-zinc-500">
                دسترسی سریع رزرو هتل
              </p>
              <div className="flex flex-wrap gap-x-3 gap-y-2 text-cs08 font-bold text-zinc-700">
                <Link
                  href="/hotel/tehran"
                  className="whitespace-nowrap transition-colors hover:text-cs-red"
                >
                  هتل‌های تهران
                </Link>
                <span aria-hidden="true" className="text-zinc-300">
                  ·
                </span>
                <Link
                  href="/hotel/mashhad"
                  className="whitespace-nowrap transition-colors hover:text-cs-red"
                >
                  هتل‌های مشهد
                </Link>
                <span aria-hidden="true" className="text-zinc-300">
                  ·
                </span>
                <Link
                  href="/hotel/kish"
                  className="whitespace-nowrap transition-colors hover:text-cs-red"
                >
                  هتل‌های کیش
                </Link>
                <span aria-hidden="true" className="text-zinc-300">
                  ·
                </span>
                <Link
                  href="/hotel?last-minute=true"
                  className="whitespace-nowrap text-cs-red transition-opacity hover:opacity-80"
                >
                  تخفیف لحظه آخری
                </Link>
              </div>
            </div>
          </aside>

          {/* ستون محتوای تب‌ها — ارتفاع ثابت برای جلوگیری از کش‌آمدن صفحه + اسکرول داخلی تمیز */}
          <div className="flex h-[470px] min-w-0 flex-1 flex-col justify-between p-5 sm:h-[490px] sm:p-6 lg:h-[510px] lg:p-8">
            <div
              ref={scrollContainerRef}
              className="custom-scrollbar min-h-0 flex-1 overflow-y-auto pl-5 sm:pl-6"
            >
              {/* تب ۱: معرفی و مزایای زروان تریپ  */}
              <article
                id="panel-overview"
                role="tabpanel"
                aria-labelledby="tab-desktop-overview"
                hidden={activeTab !== 'overview'}
                className={cn(
                  activeTab === 'overview' ? 'block' : 'hidden',
                  'space-y-6',
                )}
              >
                <header className="space-y-1.5 border-b border-zinc-100 pb-4">
                  <h2
                    id="home-seo-guide-title"
                    className="text-base font-extrabold text-zinc-900 sm:text-lg"
                    style={{ textWrap: 'balance' }}
                  >
                    {SEO_GUIDE_TABS[0].heading}
                  </h2>
                  <p className="text-cs08 font-semibold text-zinc-500">
                    {SEO_GUIDE_TABS[0].subtitle}
                  </p>
                </header>

                <div className="space-y-3 text-sm font-medium leading-7 text-zinc-600">
                  <p>
                    انتخاب محل اقامت مناسب، مهم‌ترین بخش برنامه‌ریزی هر سفر است. در
                    پلتفرم{' '}
                    <Link
                      href="/hotel"
                      className="font-bold text-cs-blue hover:underline"
                    >
                      رزرو هتل زروان تریپ 
                    </Link>
                    ، اطلاعات اتاق‌ها، نرخ روزانه، امکانات واقعی و نظرات مسافران
                    به‌صورت متمرکز در اختیار شماست تا پیش از قطعی کردن سفر،
                    بهترین تصمیم را متناسب با بودجه خود بگیرید.
                  </p>
                  <p>
                    چه برنامه سفر کاری به پایتخت و{' '}
                    <Link
                      href="/hotel/tehran"
                      className="font-bold text-zinc-800 underline decoration-zinc-300 underline-offset-4 hover:text-cs-red"
                    >
                      هتل‌های تهران
                    </Link>{' '}
                    را داشته باشید و چه قصد سفر زیارتی و تفریحی به{' '}
                    <Link
                      href="/hotel/mashhad"
                      className="font-bold text-zinc-800 underline decoration-zinc-300 underline-offset-4 hover:text-cs-red"
                    >
                      هتل‌های مشهد
                    </Link>
                    ،{' '}
                    <Link
                      href="/hotel/kish"
                      className="font-bold text-zinc-800 underline decoration-zinc-300 underline-offset-4 hover:text-cs-red"
                    >
                      کیش
                    </Link>
                    ،{' '}
                    <Link
                      href="/hotel/shiraz"
                      className="font-bold text-zinc-800 underline decoration-zinc-300 underline-offset-4 hover:text-cs-red"
                    >
                      شیراز
                    </Link>
                    ،{' '}
                    <Link
                      href="/hotel/isfahan"
                      className="font-bold text-zinc-800 underline decoration-zinc-300 underline-offset-4 hover:text-cs-red"
                    >
                      اصفهان
                    </Link>{' '}
                    یا قشم و تبریز را کرده باشید، تمام گزینه‌ها از اقامتگاه‌های
                    اقتصادی تا هتل‌های ۵ ستاره با استعلام آنی آماده رزرو هستند.
                  </p>
                </div>

                <div className="grid gap-x-8 gap-y-5 border-t border-zinc-100 pt-5 sm:grid-cols-2">
                  {ZRV_BENEFITS.map((item, idx) => (
                    <div key={item.title} className="space-y-1">
                      <h3 className="flex items-center gap-2 text-cs09 font-bold text-zinc-900">
                        <span className="text-xs font-extrabold tabular-nums text-cs-red">
                          ۰{idx + 1}.
                        </span>
                        <span>{item.title}</span>
                      </h3>
                      <p className="text-cs08 font-medium leading-6 text-zinc-500">
                        {item.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </article>

              {/* تب ۲: مراحل رزرو آنلاین هتل */}
              <article
                id="panel-booking-steps"
                role="tabpanel"
                aria-labelledby="tab-desktop-booking-steps"
                hidden={activeTab !== 'booking-steps'}
                className={cn(
                  activeTab === 'booking-steps' ? 'block' : 'hidden',
                  'space-y-6',
                )}
              >
                <header className="space-y-1.5 border-b border-zinc-100 pb-4">
                  <h2
                    className="text-base font-extrabold text-zinc-900 sm:text-lg"
                    style={{ textWrap: 'balance' }}
                  >
                    {SEO_GUIDE_TABS[1].heading}
                  </h2>
                  <p className="text-cs08 font-semibold text-zinc-500">
                    {SEO_GUIDE_TABS[1].subtitle}
                  </p>
                </header>

                <p className="text-sm font-medium leading-7 text-zinc-600">
                  ساختار رزرو آنلاین در زروان تریپ  به گونه‌ای طراحی شده که بدون
                  مراجعه حضوری یا تماس‌های طولانی، تنها در شش گام مشخص بتوانید
                  اتاق موردنظر را انتخاب و واچر معتبر خود را دریافت کنید:
                </p>

                <ol className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
                  {BOOKING_STEPS.map((item, idx) => (
                    <li
                      key={item.step}
                      className="flex items-start gap-3 border-b border-zinc-100 pb-4 last:border-b-0 sm:[&:nth-last-child(2)]:border-b-0"
                    >
                      <span className="flex-center size-8 shrink-0 rounded-lg bg-zinc-100 text-xs font-extrabold tabular-nums text-cs-dark-blue">
                        ۰{idx + 1}
                      </span>
                      <div className="space-y-1">
                        <h3 className="text-cs09 font-bold text-zinc-900">
                          {item.title}
                        </h3>
                        <p className="text-cs08 font-medium leading-6 text-zinc-500">
                          {item.description}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </article>

              {/* تب ۳: رزرو ارزان و لحظه آخری */}
              <article
                id="panel-budget-smart"
                role="tabpanel"
                aria-labelledby="tab-desktop-budget-smart"
                hidden={activeTab !== 'budget-smart'}
                className={cn(
                  activeTab === 'budget-smart' ? 'block' : 'hidden',
                  'space-y-6',
                )}
              >
                <header className="space-y-1.5 border-b border-zinc-100 pb-4">
                  <h2
                    className="text-base font-extrabold text-zinc-900 sm:text-lg"
                    style={{ textWrap: 'balance' }}
                  >
                    {SEO_GUIDE_TABS[2].heading}
                  </h2>
                  <p className="text-cs08 font-semibold text-zinc-500">
                    {SEO_GUIDE_TABS[2].subtitle}
                  </p>
                </header>

                <div className="grid gap-6 sm:grid-cols-2">
                  <div className="space-y-2">
                    <h3 className="text-cs09 font-extrabold text-zinc-900">
                      استفاده از پیشنهادهای لحظه آخری و شگفت‌انگیز
                    </h3>
                    <p className="text-cs08 font-medium leading-7 text-zinc-600">
                      اگر تاریخ سفرتان منعطف یا نزدیک است، بررسی صفحه{' '}
                      <Link
                        href="/hotel?last-minute=true"
                        className="font-bold text-cs-red hover:underline"
                      >
                        تخفیف‌های لحظه آخری
                      </Link>{' '}
                      و بخش{' '}
                      <Link
                        href="/hotel?amazing-hotels=true"
                        className="font-bold text-cs-blue hover:underline"
                      >
                        هتل‌های شگفت‌انگیز
                      </Link>{' '}
                      فرصت رزرو اتاق‌های باکیفیت را با کسر درصد چشمگیری از نرخ
                      مصوب برای شما فراهم می‌کند.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-cs09 font-extrabold text-zinc-900">
                      مرتب‌سازی بر پایه بودجه و سطح خدمات
                    </h3>
                    <p className="text-cs08 font-medium leading-7 text-zinc-600">
                      به کمک فیلترهای سقف قیمت، تعداد ستاره و مرتب‌سازی از
                      ارزان‌ترین اتاق‌ها، می‌توانید طی چند ثانیه گزینه‌های هم‌راستا
                      با برنامه مالی سفرتان را جدا کرده و بهترین نسبت کیفیت به
                      قیمت را پیدا کنید.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-cs09 font-extrabold text-zinc-900">
                      سنجش موقعیت مکانی و بازخورد مسافران
                    </h3>
                    <p className="text-cs08 font-medium leading-7 text-zinc-600">
                      انتخاب هتلی که به ایستگاه مترو، فرودگاه، اماکن زیارتی یا
                      محل جلسات شما نزدیک باشد، هزینه و زمان تردد در مقصد را
                      کاهش می‌دهد. مطالعه نظرات میهمانان قبلی نیز تصویر شفافی از
                      کیفیت واقعی اتاق و خدمات به شما می‌دهد.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-cs09 font-extrabold text-zinc-900">
                      زمان‌بندی مناسب برای رزرو زودهنگام
                    </h3>
                    <p className="text-cs08 font-medium leading-7 text-zinc-600">
                      در روزهای پرمتقاضی مانند تعطیلات نوروز، تابستان و مناسبت‌های
                      خاص، تکمیل ظرفیت سریع‌تر رخ می‌دهد؛ بنابراین ثبت رزرو از چند
                      هفته قبل حق انتخاب بیشتری در نوع اتاق و منظره در اختیارتان
                      می‌گذارد.
                    </p>
                  </div>
                </div>
              </article>

              {/* تب ۴: انواع اقامتگاه و ستاره‌بندی هتل‌ها */}
              <article
                id="panel-hotel-types"
                role="tabpanel"
                aria-labelledby="tab-desktop-hotel-types"
                hidden={activeTab !== 'hotel-types'}
                className={cn(
                  activeTab === 'hotel-types' ? 'block' : 'hidden',
                  'space-y-6',
                )}
              >
                <header className="space-y-1.5 border-b border-zinc-100 pb-4">
                  <h2
                    className="text-base font-extrabold text-zinc-900 sm:text-lg"
                    style={{ textWrap: 'balance' }}
                  >
                    {SEO_GUIDE_TABS[3].heading}
                  </h2>
                  <p className="text-cs08 font-semibold text-zinc-500">
                    {SEO_GUIDE_TABS[3].subtitle}
                  </p>
                </header>

                <div className="space-y-3">
                  <h3 className="text-cs09 font-extrabold text-zinc-900">
                    مقایسه انواع اقامتگاه
                  </h3>
                  <div className="overflow-x-auto rounded-xl border border-zinc-200/80">
                    <table className="w-full min-w-[600px] border-collapse text-right text-cs08">
                      <thead className="bg-zinc-50 text-zinc-700">
                        <tr className="border-b border-zinc-200/80">
                          <th className="px-4 py-3 font-extrabold">
                            نوع اقامتگاه
                          </th>
                          <th className="px-4 py-3 font-extrabold">
                            مهم‌ترین امکانات و خدمات
                          </th>
                          <th className="px-4 py-3 font-extrabold">
                            مناسب برای
                          </th>
                          <th className="px-4 py-3 font-extrabold">
                            بازه قیمت
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100 text-zinc-600">
                        {HOTEL_TYPES_TABLE.map((row) => (
                          <tr
                            key={row.type}
                            className="transition-colors hover:bg-zinc-50/70"
                          >
                            <td className="whitespace-nowrap px-4 py-3 font-bold text-zinc-900">
                              {row.type}
                            </td>
                            <td className="px-4 py-3 font-medium">
                              {row.features}
                            </td>
                            <td className="px-4 py-3 font-medium">
                              {row.bestFor}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 font-bold text-zinc-800">
                              {row.priceRange}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="text-cs09 font-extrabold text-zinc-900">
                    تفاوت هتل‌ها بر اساس تعداد ستاره
                  </h3>
                  <div className="overflow-x-auto rounded-xl border border-zinc-200/80">
                    <table className="w-full min-w-[540px] border-collapse text-right text-cs08">
                      <thead className="bg-zinc-50 text-zinc-700">
                        <tr className="border-b border-zinc-200/80">
                          <th className="px-4 py-3 font-extrabold">نوع هتل</th>
                          <th className="px-4 py-3 font-extrabold">
                            سطح خدمات و امکانات
                          </th>
                          <th className="px-4 py-3 font-extrabold">
                            بازه قیمت
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100 text-zinc-600">
                        {STAR_RATINGS_TABLE.map((row) => (
                          <tr
                            key={row.star}
                            className="transition-colors hover:bg-zinc-50/70"
                          >
                            <td className="whitespace-nowrap px-4 py-3 font-bold tabular-nums text-zinc-900">
                              {row.star}
                            </td>
                            <td className="px-4 py-3 font-medium">
                              {row.serviceLevel}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 font-bold text-zinc-800">
                              {row.priceRange}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </article>

              {/* تب ۵: قوانین و نکات مهم اقامت */}
              <article
                id="panel-rules-support"
                role="tabpanel"
                aria-labelledby="tab-desktop-rules-support"
                hidden={activeTab !== 'rules-support'}
                className={cn(
                  activeTab === 'rules-support' ? 'block' : 'hidden',
                  'space-y-6',
                )}
              >
                <header className="space-y-1.5 border-b border-zinc-100 pb-4">
                  <h2
                    className="text-base font-extrabold text-zinc-900 sm:text-lg"
                    style={{ textWrap: 'balance' }}
                  >
                    {SEO_GUIDE_TABS[4].heading}
                  </h2>
                  <p className="text-cs08 font-semibold text-zinc-500">
                    {SEO_GUIDE_TABS[4].subtitle}
                  </p>
                </header>

                <div className="grid gap-6 sm:grid-cols-2">
                  <div className="space-y-2 border-b border-zinc-100 pb-4">
                    <h3 className="text-cs09 font-extrabold text-zinc-900">
                      شرایط سنی پذیرش و اقامت خردسالان
                    </h3>
                    <p className="text-cs08 font-medium leading-7 text-zinc-600">
                      ثبت رزرو مستقل در هتل‌های کشور منوط به داشتن سن قانونی ۱۸
                      سال و ارائه مدرک هویتی معتبر است. همچنین تعرفه خردسالان
                      (معمولاً کودکان زیر ۲ سال بدون درخواست تخت اضافه) در اغلب
                      مراکز اقامتی رایگان بوده و قوانین دقیق هر هتل در صفحه همان
                      هتل درج شده است.
                    </p>
                  </div>

                  <div className="space-y-2 border-b border-zinc-100 pb-4">
                    <h3 className="text-cs09 font-extrabold text-zinc-900">
                      زمان‌بندی تحویل اتاق و مقررات نیم‌شارژ
                    </h3>
                    <p className="text-cs08 font-medium leading-7 text-zinc-600">
                      ساعت استاندارد پذیرش در بیشتر هتل‌ها ۱۴:۰۰ و ساعت تسویه و
                      تحویل دادن اتاق ۱۲:۰۰ ظهر است. چنانچه ساعت پرواز یا ورود
                      شما زودتر یا خروجتان دیرتر باشد، با هماهنگی پذیرش امکان
                      استفاده از تعرفه نیم‌شارژ وجود دارد.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-cs09 font-extrabold text-zinc-900">
                      ضوابط کنسلی و مدارک الزامی سفر
                    </h3>
                    <p className="text-cs08 font-medium leading-7 text-zinc-600">
                      میزان جریمه کنسلی بسته به زمان اعلام، فصل سفر و قوانین هر
                      هتل متغیر است. توصیه می‌شود پیش از نهایی‌کردن پرداخت، بندهای
                      استرداد اتاق و بخش{' '}
                      <Link
                        href="/rules"
                        className="font-bold text-cs-blue hover:underline"
                      >
                        قوانین و مقررات زروان تریپ 
                      </Link>{' '}
                      را مرور کنید و در زمان پذیرش مدارک شناسایی معتبر همراه
                      داشته باشید.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-cs09 font-extrabold text-zinc-900">
                      پاسخگویی شبانه‌روزی و پیگیری آنلاین رزرو
                    </h3>
                    <p className="text-cs08 font-medium leading-7 text-zinc-600">
                      وضعیت تمام رزروها و پیش‌فاکتورها از طریق حساب کاربری قابل
                      پیگیری است. در صورت نیاز به اصلاح اطلاعات مسافر، هماهنگی
                      ورود دیروقت یا استرداد، تیم{' '}
                      <Link
                        href="/contact-us"
                        className="font-bold text-cs-blue hover:underline"
                      >
                        پشتیبانی زروان تریپ 
                      </Link>{' '}
                      در تمام ساعت‌های شبانه‌روز آماده راهنمایی شماست.
                    </p>
                  </div>
                </div>
              </article>

              {/* تب ۶: اصطلاحات مهم هتلداری */}
              <article
                id="panel-glossary"
                role="tabpanel"
                aria-labelledby="tab-desktop-glossary"
                hidden={activeTab !== 'glossary'}
                className={cn(
                  activeTab === 'glossary' ? 'block' : 'hidden',
                  'space-y-5',
                )}
              >
                <header className="flex flex-col justify-between gap-3 border-b border-zinc-100 pb-4 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <h2
                      className="text-base font-extrabold text-zinc-900 sm:text-lg"
                      style={{ textWrap: 'balance' }}
                    >
                      {SEO_GUIDE_TABS[5].heading}
                    </h2>
                    <p className="text-cs08 font-semibold text-zinc-500">
                      {SEO_GUIDE_TABS[5].subtitle}
                    </p>
                  </div>

                  <label className="relative flex w-full items-center sm:w-64">
                    <Search
                      aria-hidden="true"
                      className="pointer-events-none absolute right-3 size-4 text-zinc-400"
                    />
                    <input
                      type="search"
                      value={glossaryQuery}
                      onChange={(e) => setGlossaryQuery(e.target.value)}
                      placeholder="جستجوی اصطلاح (مثلاً Twin)"
                      className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/70 pl-3 pr-9 text-cs08 font-semibold text-zinc-800 placeholder:text-zinc-400 focus:border-cs-dark-blue focus:bg-white"
                    />
                  </label>
                </header>

                <div className="overflow-x-auto rounded-xl border border-zinc-200/80">
                  <table className="w-full border-collapse text-right text-cs08">
                    <thead className="bg-zinc-50 text-zinc-700">
                      <tr className="border-b border-zinc-200/80">
                        <th className="px-4 py-3 font-extrabold">اصطلاح</th>
                        <th className="px-4 py-3 font-extrabold">توضیح</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 text-zinc-600">
                      {filteredGlossary.length > 0 ? (
                        filteredGlossary.map((row) => (
                          <tr
                            key={row.term}
                            className="transition-colors hover:bg-zinc-50/70"
                          >
                            <td
                              dir="ltr"
                              className="whitespace-nowrap px-4 py-2.5 text-left font-inter font-bold text-zinc-900 sm:text-right"
                            >
                              {row.term}
                            </td>
                            <td className="px-4 py-2.5 font-medium">
                              {row.meaning}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td
                            colSpan={2}
                            className="px-4 py-8 text-center text-cs08 font-semibold text-zinc-500"
                          >
                            اصطلاحی با این عبارت پیدا نشد.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </article>
            </div>

            {/* ناوبری سریع پایین پنل برای حرکت بین تب‌ها */}
            <footer className="mt-4 flex shrink-0 items-center justify-between border-t border-zinc-100 pt-4">
              <div className="text-cs75 font-semibold tabular-nums text-zinc-400">
                بخش {SEO_GUIDE_TABS[activeIndex]?.indexLabel} از ۰
                {SEO_GUIDE_TABS.length}
              </div>

              <div className="flex items-center gap-2">
                {prevTab && (
                  <button
                    type="button"
                    onClick={() => setActiveTab(prevTab.id)}
                    className="inline-flex min-h-[40px] items-center gap-1 whitespace-nowrap rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-cs08 font-bold text-zinc-700 transition-colors hover:bg-zinc-50"
                  >
                    <ChevronRight className="size-4" aria-hidden="true" />
                    <span>بخش قبلی</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={!nextTab}
                  onClick={() => nextTab && setActiveTab(nextTab.id)}
                  className="inline-flex min-h-[40px] items-center gap-1 whitespace-nowrap rounded-xl bg-cs-dark-blue px-3.5 py-2 text-cs08 font-bold text-white transition-opacity hover:opacity-90 disabled:pointer-events-none disabled:opacity-40"
                >
                  <span>بخش بعدی</span>
                  <ChevronLeft className="size-4" aria-hidden="true" />
                </button>
              </div>
            </footer>
          </div>
        </div>
      </div>
    </section>
  );
}
