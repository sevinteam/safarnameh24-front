import {
  BadgePercent,
  Building2,
  Headset,
  ShieldCheck,
  RotateCcw,
  TicketCheck,
} from 'lucide-react';

export const FEATURES = [
  {
    id: 'best-price',
    title: 'تضمین بهترین نرخ اقامت',
    description: 'رزرو مستقیم با کمترین قیمت و بدون کارمزد پنهان',
    icon: BadgePercent,
  },
  {
    id: 'support-24-7',
    title: 'پشتیبانی ۲۴ ساعته',
    description: 'همراهی همیشگی از لحظه جستجو تا پایان اقامت',
    icon: Headset,
  },
  {
    id: 'variety',
    title: 'تنوع گسترده اقامتگاه‌ها',
    description: 'پوشش کامل هتل‌ها، بوتیک‌هتل‌ها و بوم‌گردی‌های منتخب',
    icon: Building2,
  },
  {
    id: 'secure-booking',
    title: 'پرداخت امن و مطمئن',
    description: 'تراکنش ایمن از طریق درگاه‌های معتبر بانکی',
    icon: ShieldCheck,
  },
  {
    id: 'instant-voucher',
    title: 'صدور آنی واچر',
    description: 'دریافت فوری تاییدیه رزرو بلافاصله پس از پرداخت',
    icon: TicketCheck,
  },
  {
    id: 'easy-cancel',
    title: 'استرداد سریع و شفاف',
    description: 'لغو آنلاین رزرو و بازگشت وجه در کوتاه‌ترین زمان',
    icon: RotateCcw,
  },
];
