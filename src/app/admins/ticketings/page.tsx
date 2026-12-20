'use client';

import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import moment from 'jalali-moment';
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCheck,
  Clock,
  Home,
  Hotel,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  Paperclip,
  Phone,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { axiosInstance } from '@/utils/axios';
import {
  AdminProfileInfo,
  logoutAdminSession,
  toPersianDigits,
  verifyAdminSession,
} from '@/lib/adminSession';

interface TicketMessage {
  id: string;
  sender: 'user' | 'admin';
  text: string;
  timestamp: string;
  status: 'sent' | 'delivered' | 'read';
}

interface AdminTicket {
  id: number;
  trackingCode: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  avatarUrl: string | null;
  department: string;
  status: 'open' | 'in_progress' | 'closed';
  priority: 'urgent' | 'normal' | 'low';
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  hotelInfo?: {
    name: string;
    city: string;
    checkIn: string;
    checkOut: string;
  };
  messages: TicketMessage[];
}

type GuardState =
  | 'checking'
  | 'authorized'
  | 'unauthenticated'
  | 'forbidden'
  | 'error';

const CANNED_RESPONSES = [
  'درود! درخواست شما دریافت شد و هم‌اکنون با هتل در حال پیگیری هستیم؛ لطفاً چند لحظه شکیبا باشید.',
  'واچر رسمی هتل صادر گردید و در پنل کاربری در بخش رزروها قابل دانلود است.',
  'مبلغ مورد نظر طبق ضوابط کنسلی تا ۷۲ ساعت کاری آینده به شماره شبای ثبت‌شده واریز خواهد شد.',
  'لطفاً تصویر رسید پرداخت یا کد پیگیری رزرو را در همین چت ارسال بفرمایید.',
  'تیکت شما جهت بررسی تخصصی به دپارتمان مالی و حسابداری ارجاع داده شد.',
];

function normalizeTicketStatus(raw: unknown): 'open' | 'in_progress' | 'closed' {
  const val = String(raw || '').toLowerCase();
  if (val === 'closed' || val === 'resolved' || val === 'done') return 'closed';
  if (val === 'in_progress' || val === 'pending' || val === 'answered') {
    return 'in_progress';
  }
  return 'open';
}

function normalizeTicketPriority(raw: unknown): 'urgent' | 'normal' | 'low' {
  const val = String(raw || '').toLowerCase();
  if (val === 'urgent' || val === 'high') return 'urgent';
  if (val === 'low') return 'low';
  return 'normal';
}

function mapBackendTicket(raw: any): AdminTicket {
  const rawMessages = Array.isArray(raw?.messages) ? raw.messages : [];
  const mappedMessages: TicketMessage[] = rawMessages.map((m: any, idx: number) => ({
    id: String(m?.id ?? `msg-${idx}`),
    sender:
      m?.sender === 'admin' ||
      m?.from === 'answerer' ||
      m?.is_admin === true ||
      m?.is_staff === true
        ? 'admin'
        : 'user',
    text: String(m?.text ?? m?.message ?? m?.content ?? ''),
    timestamp: String(
      m?.timestamp ?? m?.created_at_jalali ?? m?.created_at ?? '',
    ),
    status: m?.is_read ? 'read' : 'delivered',
  }));

  const lastMsg =
    raw?.last_message ??
    mappedMessages[mappedMessages.length - 1]?.text ??
    raw?.subject ??
    'تیکت جدید';

  return {
    id: Number(raw?.id ?? 0),
    trackingCode: String(raw?.tracking_code ?? raw?.code ?? `TK-${raw?.id ?? '0'}`),
    customerName: String(
      raw?.customer_name ?? raw?.user_name ?? raw?.full_name ?? 'کاربر زروان تریپ ',
    ),
    customerPhone: String(raw?.customer_phone ?? raw?.phone_number ?? raw?.phone ?? ''),
    customerEmail: String(raw?.customer_email ?? raw?.email ?? ''),
    avatarUrl:
      typeof raw?.avatar_url === 'string' && raw.avatar_url
        ? raw.avatar_url
        : typeof raw?.user_image === 'string' && raw.user_image
          ? raw.user_image
          : null,
    department: String(raw?.department ?? raw?.category ?? 'پشتیبانی'),
    status: normalizeTicketStatus(raw?.status),
    priority: normalizeTicketPriority(raw?.priority),
    lastMessage: String(lastMsg),
    lastMessageTime: String(
      raw?.last_message_time ?? raw?.updated_at_jalali ?? raw?.created_at_jalali ?? '',
    ),
    unreadCount: Number(raw?.unread_count ?? 0),
    hotelInfo: raw?.hotel_info
      ? {
          name: String(raw.hotel_info.name || ''),
          city: String(raw.hotel_info.city || ''),
          checkIn: String(raw.hotel_info.check_in || raw.hotel_info.checkIn || ''),
          checkOut: String(raw.hotel_info.check_out || raw.hotel_info.checkOut || ''),
        }
      : undefined,
    messages: mappedMessages,
  };
}

export default function SecureAdminTicketingsPage(): ReactNode {
  const router = useRouter();

  const [guardState, setGuardState] = useState<GuardState>('checking');
  const [guardMessage, setGuardMessage] = useState<string>('');
  const [adminProfile, setAdminProfile] = useState<AdminProfileInfo>({
    firstName: 'ادمین',
    lastName: 'پشتیبانی',
    phoneNumber: '',
    image: null,
  });

  const [tickets, setTickets] = useState<AdminTicket[]>([]);
  const [ticketsLoading, setTicketsLoading] = useState<boolean>(false);
  const [ticketingEndpointMissing, setTicketingEndpointMissing] =
    useState<boolean>(false);
  const [actionError, setActionError] = useState<string>('');

  const [selectedTicketId, setSelectedTicketId] = useState<number | null>(null);
  const [filterStatus, setFilterStatus] = useState<
    'all' | 'open' | 'in_progress' | 'closed'
  >('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [replyText, setReplyText] = useState<string>('');
  const [sendingReply, setSendingReply] = useState<boolean>(false);
  const [adminOnline, setAdminOnline] = useState<boolean>(true);
  const [showCustomerDetails, setShowCustomerDetails] =
    useState<boolean>(false);
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);

  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const lastVerifiedAtRef = useRef<number>(0);

  const fetchAdminTickets = useCallback(async () => {
    setTicketsLoading(true);
    setActionError('');
    try {
      const res = await axiosInstance.get('/tickets/admin/');
      const rawPayload = res?.data;
      const list = Array.isArray(rawPayload)
        ? rawPayload
        : Array.isArray(rawPayload?.results)
          ? rawPayload.results
          : Array.isArray(rawPayload?.data)
            ? rawPayload.data
            : [];

      const mapped = list.map(mapBackendTicket);
      setTickets(mapped);
      setTicketingEndpointMissing(false);
      if (
        mapped.length > 0 &&
        typeof window !== 'undefined' &&
        window.innerWidth >= 768
      ) {
        setSelectedTicketId((prev) => prev ?? mapped[0].id);
      }
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 401) {
        setGuardState('unauthenticated');
        router.replace('/admins/ticketings/login');
        return;
      }
      if (status === 403) {
        setGuardState('forbidden');
        setGuardMessage(
          'دسترسی غیرمجاز (فقط مخصوص ادمین). حساب فعلی مجوز مشاهده تیکت‌های ادمین را ندارد.',
        );
        return;
      }
      if (status === 404) {
        setTicketingEndpointMissing(true);
        setTickets([]);
        return;
      }
      setActionError('بارگذاری لیست تیکت‌ها با خطا مواجه شد.');
    } finally {
      setTicketsLoading(false);
    }
  }, [router]);

  const verifyAccess = useCallback(
    async (showLoader = true) => {
      if (showLoader) {
        setGuardState('checking');
      }
      const result = await verifyAdminSession();

      if (result.status === 'authorized') {
        lastVerifiedAtRef.current = Date.now();
        setAdminProfile(result.admin);
        setGuardState('authorized');
        setGuardMessage('');
        fetchAdminTickets();
        return;
      }

      if (result.status === 'unauthenticated') {
        setGuardState('unauthenticated');
        setGuardMessage(result.message);
        router.replace('/admins/ticketings/login');
        return;
      }

      if (result.status === 'forbidden') {
        setGuardState('forbidden');
        setGuardMessage(result.message);
        return;
      }

      setGuardState('error');
      setGuardMessage(result.message);
    },
    [fetchAdminTickets, router],
  );

  useEffect(() => {
    verifyAccess(true);
  }, [verifyAccess]);

  // Re-verify admin authorization if the tab regains focus after 60s
  useEffect(() => {
    if (guardState !== 'authorized') return;
    const onFocusOrVisible = () => {
      if (document.visibilityState === 'hidden') return;
      if (Date.now() - lastVerifiedAtRef.current > 60_000) {
        verifyAdminSession().then((res) => {
          if (res.status === 'authorized') {
            lastVerifiedAtRef.current = Date.now();
            setAdminProfile(res.admin);
          } else if (res.status === 'unauthenticated') {
            setGuardState('unauthenticated');
            router.replace('/admins/ticketings/login');
          } else if (res.status === 'forbidden') {
            setGuardState('forbidden');
            setGuardMessage(res.message);
          } else {
            setGuardState('error');
            setGuardMessage(res.message);
          }
        });
      }
    };

    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    return () => {
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, [guardState, router]);

  const activeTicket = useMemo(() => {
    if (selectedTicketId === null) return null;
    return tickets.find((t) => t.id === selectedTicketId) || null;
  }, [tickets, selectedTicketId]);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tickets.filter((t) => {
      const matchesStatus =
        filterStatus === 'all' || t.status === filterStatus;
      if (!q) return matchesStatus;
      const matchesSearch =
        t.customerName.toLowerCase().includes(q) ||
        t.trackingCode.toLowerCase().includes(q) ||
        t.lastMessage.toLowerCase().includes(q) ||
        t.customerPhone.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [tickets, filterStatus, searchQuery]);

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;
    container.scrollTop = container.scrollHeight;
  }, [activeTicket?.id, activeTicket?.messages.length]);

  const handleSecureLogout = async () => {
    setIsLoggingOut(true);
    await logoutAdminSession();
    setIsLoggingOut(false);
    router.replace('/admins/ticketings/login');
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!replyText.trim() || !activeTicket || sendingReply) return;

    const currentText = replyText.trim();
    const targetTicketId = activeTicket.id;
    setSendingReply(true);
    setActionError('');

    try {
      await axiosInstance.post(`/tickets/admin/${targetTicketId}/messages/`, {
        message: currentText,
        text: currentText,
      });

      const nowTime = toPersianDigits(moment().locale('fa').format('HH:mm'));
      const newMessage: TicketMessage = {
        id: `msg-${Date.now()}`,
        sender: 'admin',
        text: currentText,
        timestamp: nowTime,
        status: 'sent',
      };

      setTickets((prev) =>
        prev.map((t) =>
          t.id === targetTicketId
            ? {
                ...t,
                lastMessage: currentText,
                lastMessageTime: nowTime,
                status: t.status === 'open' ? 'in_progress' : t.status,
                messages: [...t.messages, newMessage],
              }
            : t,
        ),
      );
      setReplyText('');
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 401) {
        router.replace('/admins/ticketings/login');
        return;
      }
      if (status === 403) {
        setGuardState('forbidden');
        return;
      }
      setActionError('ارسال پاسخ با خطا مواجه شد. لطفاً دوباره تلاش کنید.');
    } finally {
      setSendingReply(false);
    }
  };

  const handleUpdateTicketStatus = async (
    newStatus: 'open' | 'closed',
  ) => {
    if (!activeTicket) return;
    setActionError('');
    try {
      await axiosInstance.patch(`/tickets/admin/${activeTicket.id}/`, {
        status: newStatus,
      });
      setTickets((prev) =>
        prev.map((t) =>
          t.id === activeTicket.id ? { ...t, status: newStatus } : t,
        ),
      );
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 401) {
        router.replace('/admins/ticketings/login');
        return;
      }
      if (status === 403) {
        setGuardState('forbidden');
        return;
      }
      setActionError('تغییر وضعیت تیکت با خطا مواجه شد.');
    }
  };

  // ==================== FAIL-CLOSED SECURITY GATES ====================

  if (guardState === 'checking' || guardState === 'unauthenticated') {
    return (
      <main
        dir="rtl"
        className="flex h-dvh w-dvw flex-col items-center justify-center bg-[#070B14] px-4 text-center text-slate-100"
      >
        <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#0F1629] p-7 shadow-2xl">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-blue-500/15 text-blue-400">
            {guardState === 'checking' ? (
              <Loader2 className="size-7 animate-spin" />
            ) : (
              <Lock className="size-7" />
            )}
          </div>
          <h1 className="text-base font-black text-white">
            {guardState === 'checking'
              ? 'در حال راستی‌آزمایی نشست ادمین...'
              : 'نیاز به ورود ادمین'}
          </h1>
          <p className="mt-2 text-xs leading-6 text-slate-400">
            {guardState === 'checking'
              ? 'در حال بررسی اعتبار نشست و سطح دسترسی مدیریت از سرور زروان تریپ .'
              : guardMessage ||
                'برای ورود به میز کار تیکت‌ها باید با شماره همراه ادمین وارد شوید.'}
          </p>
          {guardState === 'unauthenticated' && (
            <Link
              href="/admins/ticketings/login"
              className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 text-xs font-bold text-white transition-colors hover:bg-blue-500"
            >
              <ShieldCheck className="size-4" />
              <span>رفتن به صفحه ورود ادمین</span>
            </Link>
          )}
        </div>
      </main>
    );
  }

  if (guardState === 'forbidden' || guardState === 'error') {
    const isForbidden = guardState === 'forbidden';
    return (
      <main
        dir="rtl"
        className="flex h-dvh w-dvw flex-col items-center justify-center bg-[#070B14] px-4 text-center text-slate-100"
      >
        <div className="w-full max-w-md rounded-2xl border border-rose-500/30 bg-[#0F1629] p-7 shadow-2xl">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400 ring-1 ring-rose-500/30">
            {isForbidden ? (
              <ShieldAlert className="size-7" />
            ) : (
              <AlertTriangle className="size-7" />
            )}
          </div>
          <h1 className="text-base font-black text-white">
            {isForbidden
              ? 'دسترسی غیرمجاز (فقط مخصوص ادمین)'
              : 'خطا در تایید دسترسی امنیتی'}
          </h1>
          <p className="mt-2.5 text-xs leading-6 text-slate-300">
            {guardMessage ||
              (isForbidden
                ? 'حساب کاربری فعلی شما دسترسی مدیریت (ادمین) ندارد. کاربران عادی به هیچ عنوان امکان مشاهده تیکت‌های ادمین را ندارند.'
                : 'امکان برقراری ارتباط امن با سرور تایید هویت وجود ندارد. این پنل تا تایید مجدد قفل باقی می‌ماند.')}
          </p>

          <div className="mt-6 flex flex-col gap-2.5">
            {isForbidden ? (
              <button
                type="button"
                disabled={isLoggingOut}
                onClick={handleSecureLogout}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 text-xs font-bold text-white transition-colors hover:bg-rose-500 disabled:opacity-60"
              >
                {isLoggingOut ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <LogOut className="size-4" />
                )}
                <span>خروج از حساب فعلی و ورود با شماره ادمین</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => verifyAccess(true)}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-xs font-bold text-white transition-colors hover:bg-blue-500"
              >
                <RefreshCw className="size-4" />
                <span>بررسی مجدد دسترسی</span>
              </button>
            )}

            <Link
              href="/"
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 text-xs font-bold text-slate-300 transition-colors hover:bg-white/10"
            >
              <Home className="size-4" />
              <span>بازگشت به صفحه اصلی</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // ==================== AUTHORIZED ADMIN WORKSPACE ====================

  return (
    <div
      dir="rtl"
      className="fixed inset-0 flex flex-col h-dvh w-dvw overflow-hidden bg-[#0A0E1A] text-slate-100 font-sans overscroll-none touch-manipulation select-none"
    >
      {/* Top Header Bar */}
      <header className="h-[60px] bg-[#111827] border-b border-white/10 px-4 flex items-center justify-between shrink-0 z-30">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/"
            className="flex items-center justify-center size-9 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 transition-colors shrink-0"
            title="بازگشت به سایت"
          >
            <Home className="size-4" />
          </Link>
          <div className="flex items-center gap-2 min-w-0">
            <div className="size-8 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center font-black text-white text-xs shadow-md shrink-0">
              ZT
            </div>
            <div className="min-w-0">
              <span className="font-bold text-sm text-white block truncate">
                وب‌اپ تیکتینگ ادمین
              </span>
              <span className="text-[11px] text-slate-400 block truncate">
                پنل امن پاسخگویی زروان تریپ 
              </span>
            </div>
          </div>
        </div>

        {/* Center Status Controls */}
        <div className="hidden lg:flex items-center gap-3">
          <button
            type="button"
            onClick={() => setAdminOnline((prev) => !prev)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold transition-all border ${
              adminOnline
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
            }`}
          >
            <span
              className={`size-2 rounded-full ${
                adminOnline ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'
              }`}
            />
            <span>
              {adminOnline
                ? 'ادمین آنلاین و آماده پاسخگویی'
                : 'حالت آفلاین / مشغول'}
            </span>
          </button>

          <div className="flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-full text-xs text-slate-300 border border-white/5">
            <Clock className="size-3.5 text-blue-400" />
            <span>
              زمان تهران: {toPersianDigits(moment().locale('fa').format('HH:mm'))}
            </span>
          </div>

          <Link
            href="/admin-review"
            className="flex items-center gap-1.5 bg-white/5 hover:bg-white/10 px-3 py-1.5 rounded-full text-xs text-slate-200 border border-white/10 transition-colors"
          >
            <ShieldCheck className="size-3.5 text-emerald-400" />
            <span>مدیریت نظرات</span>
          </Link>
        </div>

        {/* Left Side: Admin Profile & Secure Logout */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="text-left hidden sm:block">
            <span className="block text-xs font-bold text-white">
              {`${adminProfile.firstName} ${adminProfile.lastName}`.trim()}
            </span>
            <span className="block text-[10px] text-emerald-400 font-mono" dir="ltr">
              {adminProfile.phoneNumber || 'Verified Admin'}
            </span>
          </div>

          <div className="relative size-9 rounded-full ring-2 ring-emerald-500/40 overflow-hidden bg-slate-800 shrink-0">
            {adminProfile.image ? (
              <Image
                src={adminProfile.image}
                alt="Admin"
                width={36}
                height={36}
                className="size-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="size-full flex items-center justify-center bg-blue-600 text-white font-bold text-xs">
                AD
              </div>
            )}
            <span
              className={`absolute bottom-0 right-0 size-2.5 rounded-full border-2 border-[#111827] ${
                adminOnline ? 'bg-emerald-500' : 'bg-rose-500'
              }`}
            />
          </div>

          <button
            type="button"
            disabled={isLoggingOut}
            onClick={handleSecureLogout}
            title="خروج امن از پنل ادمین"
            className="flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/20 text-xs font-bold transition-colors disabled:opacity-50"
          >
            <LogOut className="size-4" />
            <span className="hidden sm:inline">خروج</span>
          </button>
        </div>
      </header>

      {actionError && (
        <div className="bg-rose-500/15 border-b border-rose-500/30 px-4 py-2 text-xs text-rose-200 flex items-center justify-between shrink-0">
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError('')}
            className="text-rose-300 hover:text-white"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      {/* Main Content Area: Fixed-Height Responsive Split Panes */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* Panel 1: Tickets Master List */}
        <aside
          className={`w-full md:w-[320px] lg:w-[360px] bg-[#0E1322] border-l border-white/10 flex flex-col min-h-0 shrink-0 z-20 ${
            activeTicket ? 'hidden md:flex' : 'flex'
          }`}
        >
          {/* Search & Filters */}
          <div className="p-3 border-b border-white/10 flex flex-col gap-2.5 shrink-0">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  placeholder="جستجوی نام مسافر، شماره تیکت..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-[#182032] border border-white/10 rounded-lg pr-9 pl-8 py-2 text-[16px] lg:text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-500 touch-manipulation"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={fetchAdminTickets}
                disabled={ticketsLoading}
                title="بروزرسانی تیکت‌ها"
                className="flex size-9 items-center justify-center rounded-lg border border-white/10 bg-[#182032] text-slate-300 hover:bg-white/10 hover:text-white transition-colors shrink-0"
              >
                <RefreshCw
                  className={`size-4 ${ticketsLoading ? 'animate-spin' : ''}`}
                />
              </button>
            </div>

            {/* Filter Tabs */}
            <div className="grid grid-cols-4 gap-1 p-1 bg-[#131B2E] rounded-lg text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setFilterStatus('all')}
                className={`py-1.5 rounded-md transition-colors ${
                  filterStatus === 'all'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                همه ({toPersianDigits(tickets.length)})
              </button>
              <button
                type="button"
                onClick={() => setFilterStatus('open')}
                className={`py-1.5 rounded-md transition-colors flex items-center justify-center gap-1 ${
                  filterStatus === 'open'
                    ? 'bg-rose-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>باز</span>
              </button>
              <button
                type="button"
                onClick={() => setFilterStatus('in_progress')}
                className={`py-1.5 rounded-md transition-colors ${
                  filterStatus === 'in_progress'
                    ? 'bg-amber-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                جاری
              </button>
              <button
                type="button"
                onClick={() => setFilterStatus('closed')}
                className={`py-1.5 rounded-md transition-colors ${
                  filterStatus === 'closed'
                    ? 'bg-slate-700 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                بسته
              </button>
            </div>
          </div>

          {/* Ticket Cards List */}
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain divide-y divide-white/5 custom-scrollbar">
            {ticketsLoading ? (
              <div className="p-8 flex flex-col items-center justify-center text-slate-400 text-xs gap-2.5">
                <Loader2 className="size-6 animate-spin text-blue-400" />
                <span>در حال دریافت تیکت‌ها از سرور...</span>
              </div>
            ) : filteredTickets.length === 0 ? (
              <div className="p-6 text-center text-slate-400 text-xs leading-6 space-y-2">
                <MessageSquare className="size-8 mx-auto text-slate-600" />
                <p className="font-bold text-slate-300">
                  {ticketingEndpointMissing
                    ? 'سرویس تیکتینگ بک‌اند آماده اتصال است'
                    : 'تیکتی یافت نشد'}
                </p>
                <p className="text-[11px] text-slate-500">
                  {ticketingEndpointMissing
                    ? 'احراز هویت ادمین با موفقیت تایید شد. پس از راه‌اندازی اپ تیکتینگ در جنگو (/api/v1/tickets/admin/)، تیکت‌های کاربران در این بخش نمایش داده می‌شوند.'
                    : 'هیچ تیکتی با فیلتر انتخاب‌شده وجود ندارد.'}
                </p>
              </div>
            ) : (
              filteredTickets.map((item) => {
                const isSelected = item.id === activeTicket?.id;
                return (
                  <button
                    type="button"
                    key={item.id}
                    onClick={() => {
                      setSelectedTicketId(item.id);
                      setShowCustomerDetails(false);
                      setTickets((prev) =>
                        prev.map((t) =>
                          t.id === item.id ? { ...t, unreadCount: 0 } : t,
                        ),
                      );
                    }}
                    className={`w-full text-right p-3.5 transition-colors cursor-pointer flex gap-3 relative touch-manipulation ${
                      isSelected
                        ? 'bg-blue-600/15 border-r-4 border-blue-500'
                        : 'hover:bg-white/[0.03]'
                    }`}
                  >
                    <div className="relative size-11 rounded-full overflow-hidden bg-slate-800 shrink-0 flex items-center justify-center">
                      {item.avatarUrl ? (
                        <Image
                          src={item.avatarUrl}
                          alt={item.customerName}
                          width={44}
                          height={44}
                          className="size-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <User className="size-5 text-slate-400" />
                      )}
                      {item.unreadCount > 0 && (
                        <span className="absolute -top-1 -right-1 size-5 bg-rose-500 text-white font-bold text-[10px] rounded-full flex items-center justify-center shadow-lg border-2 border-[#0E1322]">
                          {toPersianDigits(item.unreadCount)}
                        </span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-xs text-white truncate">
                          {item.customerName}
                        </span>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {item.lastMessageTime}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1.5">
                        <span className="text-blue-400 font-medium truncate">
                          {item.department}
                        </span>
                        <span className="text-[10px] text-slate-500 bg-white/5 px-1.5 py-0.5 rounded font-mono">
                          {item.trackingCode}
                        </span>
                      </div>

                      <p className="text-xs text-slate-300 truncate leading-relaxed">
                        {item.lastMessage}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Panel 2: Active Chat Conversation */}
        <main
          className={`flex-1 flex flex-col min-h-0 bg-[#080B14] overflow-hidden ${
            !activeTicket ? 'hidden md:flex' : 'flex'
          }`}
        >
          {activeTicket ? (
            <>
              {/* Chat Sub-Header */}
              <div className="h-[60px] bg-[#101626] border-b border-white/10 px-4 flex items-center justify-between shrink-0 z-10">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTicketId(null);
                      setShowCustomerDetails(false);
                    }}
                    className="md:hidden flex items-center justify-center size-8 rounded-lg bg-white/5 text-slate-300 shrink-0"
                    aria-label="بازگشت به لیست تیکت‌ها"
                  >
                    <X className="size-4" />
                  </button>

                  <div className="relative size-10 rounded-full overflow-hidden bg-slate-800 shrink-0 flex items-center justify-center">
                    {activeTicket.avatarUrl ? (
                      <Image
                        src={activeTicket.avatarUrl}
                        alt={activeTicket.customerName}
                        width={40}
                        height={40}
                        className="size-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <User className="size-5 text-slate-400" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-white truncate">
                        {activeTicket.customerName}
                      </span>
                      <span className="text-[10px] bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded-full font-mono shrink-0">
                        {activeTicket.trackingCode}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-400">
                      <span className="truncate">{activeTicket.department}</span>
                      {activeTicket.customerPhone && (
                        <>
                          <span>•</span>
                          <span dir="ltr" className="font-mono">
                            {activeTicket.customerPhone}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions on active ticket */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowCustomerDetails((prev) => !prev)}
                    className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
                      showCustomerDetails
                        ? 'bg-blue-600 text-white border-blue-500'
                        : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                    }`}
                  >
                    <User className="size-3.5" />
                    <span className="hidden sm:inline">اطلاعات مسافر</span>
                  </button>

                  {activeTicket.status === 'closed' ? (
                    <button
                      type="button"
                      onClick={() => handleUpdateTicketStatus('open')}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
                    >
                      <RefreshCw className="size-3.5" />
                      <span>بازگشایی تیکت</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleUpdateTicketStatus('closed')}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-rose-500/20 hover:text-rose-300 text-slate-300 border border-white/10 transition-colors"
                    >
                      <Lock className="size-3.5" />
                      <span className="hidden sm:inline">بستن تیکت</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Messages Scroll Area */}
              <div
                ref={messagesContainerRef}
                className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-4 custom-scrollbar bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#10172A] via-[#080B14] to-[#080B14]"
              >
                {activeTicket.hotelInfo && (
                  <div className="mx-auto max-w-lg bg-[#141C30] border border-blue-500/20 rounded-xl p-3.5 shadow-lg flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="size-10 rounded-lg bg-blue-600/20 text-blue-400 flex items-center justify-center shrink-0">
                        <Hotel className="size-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-white truncate">
                            {activeTicket.hotelInfo.name}
                          </span>
                          <span className="text-[10px] text-slate-400 bg-white/5 px-1.5 py-0.5 rounded shrink-0">
                            {activeTicket.hotelInfo.city}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5 truncate">
                          <Calendar className="size-3 text-blue-400 shrink-0" />
                          ورود: {activeTicket.hotelInfo.checkIn} — خروج:{' '}
                          {activeTicket.hotelInfo.checkOut}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {activeTicket.messages.map((msg) => {
                  const isAdmin = msg.sender === 'admin';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isAdmin ? 'items-start' : 'items-end'}`}
                    >
                      <div className="flex items-end gap-2 max-w-[85%] sm:max-w-[70%]">
                        {!isAdmin && (
                          <div className="size-7 rounded-full overflow-hidden bg-slate-800 shrink-0 mb-1 flex items-center justify-center">
                            {activeTicket.avatarUrl ? (
                              <Image
                                src={activeTicket.avatarUrl}
                                alt="Avatar"
                                width={28}
                                height={28}
                                className="size-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                            ) : (
                              <User className="size-3.5 text-slate-400" />
                            )}
                          </div>
                        )}

                        <div
                          className={`rounded-2xl px-4 py-2.5 text-xs sm:text-sm leading-relaxed shadow-sm ${
                            isAdmin
                              ? 'bg-gradient-to-tr from-blue-600 to-indigo-600 text-white rounded-br-none'
                              : 'bg-[#192238] border border-white/10 text-slate-100 rounded-bl-none'
                          }`}
                        >
                          <p className="whitespace-pre-wrap select-text">
                            {msg.text}
                          </p>
                          <div
                            className={`flex items-center justify-end gap-1.5 mt-1.5 text-[10px] ${
                              isAdmin ? 'text-blue-200' : 'text-slate-400'
                            }`}
                          >
                            <span>{msg.timestamp}</span>
                            {isAdmin && (
                              <span>
                                {msg.status === 'read' ? (
                                  <CheckCheck className="size-3 text-emerald-300" />
                                ) : (
                                  <Check className="size-3" />
                                )}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Quick Canned Responses Drawer */}
              <div className="bg-[#0E1424] border-t border-white/5 px-3 py-2 overflow-x-auto flex gap-2 shrink-0 custom-scrollbar">
                <span className="text-[11px] font-bold text-slate-400 shrink-0 flex items-center gap-1 pl-1">
                  <Sparkles className="size-3 text-amber-400" />
                  پاسخ‌های آماده:
                </span>
                {CANNED_RESPONSES.map((resp, i) => (
                  <button
                    type="button"
                    key={i}
                    onClick={() => setReplyText(resp)}
                    className="text-[11px] bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white px-2.5 py-1 rounded-full whitespace-nowrap border border-white/5 transition-colors"
                  >
                    {resp.slice(0, 32)}...
                  </button>
                ))}
              </div>

              {/* Fixed Chat Input Bar: 16px font on mobile/tablet prevents browser auto-zoom */}
              <form
                onSubmit={handleSendMessage}
                className="bg-[#111827] border-t border-white/10 p-3 flex items-center gap-2 shrink-0 z-20"
              >
                <button
                  type="button"
                  className="size-10 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center transition-colors shrink-0"
                  title="پیوست فایل یا تصویر"
                >
                  <Paperclip className="size-5" />
                </button>

                <input
                  type="text"
                  placeholder="پاسخ ادمین را بنویسید..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  className="flex-1 bg-[#1A2234] border border-white/10 rounded-xl px-4 py-2.5 text-[16px] lg:text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-500 touch-manipulation transition-all"
                />

                <button
                  type="submit"
                  disabled={!replyText.trim() || sendingReply}
                  className={`size-10 rounded-xl flex items-center justify-center shrink-0 transition-all ${
                    replyText.trim() && !sendingReply
                      ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/30'
                      : 'bg-white/5 text-slate-500 cursor-not-allowed'
                  }`}
                  title="ارسال پیام"
                >
                  {sendingReply ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Send className="size-5 rotate-180" />
                  )}
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400">
              <div className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <ShieldCheck className="size-8" />
              </div>
              <p className="font-bold text-sm text-white">
                {ticketingEndpointMissing
                  ? 'احراز هویت ادمین برقرار است'
                  : 'لطفاً یک تیکت را برای مشاهده گفتگو انتخاب کنید.'}
              </p>
              <p className="mt-2 max-w-md text-xs leading-6 text-slate-400">
                {ticketingEndpointMissing
                  ? 'نشست شما با دسترسی ادمین روی مسیر امن /admins/ticketings تایید شد. به محض فعال‌سازی اندپوینت تیکتینگ روی بک‌اند جنگو (/api/v1/tickets/admin/)، تمامی تیکت‌های مسافران اینجا بارگذاری خواهند شد.'
                  : 'با انتخاب هر تیکت از ستون کناری می‌توانید تاریخچه مکالمه، مشخصات رزرو و پاسخ‌های آماده را مدیریت کنید.'}
              </p>
            </div>
          )}
        </main>

        {/* Panel 3 (Slide-in): Customer & Booking Profile */}
        {showCustomerDetails && activeTicket && (
          <aside className="absolute inset-0 md:static md:w-[300px] bg-[#0E1322] border-r border-white/10 flex flex-col shrink-0 overflow-y-auto overscroll-contain p-4 z-30 custom-scrollbar">
            <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-4">
              <span className="font-bold text-xs text-white">
                مشخصات مسافر و رزرو
              </span>
              <button
                type="button"
                onClick={() => setShowCustomerDetails(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex flex-col items-center text-center mb-5">
              <div className="size-16 rounded-full overflow-hidden bg-slate-800 mb-2.5 ring-2 ring-blue-500/30 flex items-center justify-center">
                {activeTicket.avatarUrl ? (
                  <Image
                    src={activeTicket.avatarUrl}
                    alt={activeTicket.customerName}
                    width={64}
                    height={64}
                    className="size-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <User className="size-7 text-slate-400" />
                )}
              </div>
              <span className="font-bold text-sm text-white">
                {activeTicket.customerName}
              </span>
              <span className="text-[11px] text-blue-400">
                کاربر زروان تریپ 
              </span>
            </div>

            <div className="space-y-3 text-xs mb-6">
              {activeTicket.customerPhone && (
                <div className="bg-[#141B2D] p-2.5 rounded-lg border border-white/5">
                  <span className="text-[10px] text-slate-400 block mb-0.5">
                    شماره تماس مسافر:
                  </span>
                  <span
                    className="font-bold text-white flex items-center gap-1.5 font-mono"
                    dir="ltr"
                  >
                    <Phone className="size-3 text-emerald-400" />
                    {activeTicket.customerPhone}
                  </span>
                </div>
              )}

              {activeTicket.customerEmail && (
                <div className="bg-[#141B2D] p-2.5 rounded-lg border border-white/5">
                  <span className="text-[10px] text-slate-400 block mb-0.5">
                    پست الکترونیک:
                  </span>
                  <span
                    className="font-bold text-white flex items-center gap-1.5 truncate"
                    dir="ltr"
                  >
                    <Mail className="size-3 text-blue-400 shrink-0" />
                    {activeTicket.customerEmail}
                  </span>
                </div>
              )}

              {activeTicket.hotelInfo && (
                <div className="bg-[#141B2D] p-2.5 rounded-lg border border-white/5">
                  <span className="text-[10px] text-slate-400 block mb-1">
                    رزرو مرتبط:
                  </span>
                  <div className="font-bold text-white mb-0.5">
                    {activeTicket.hotelInfo.name} ({activeTicket.hotelInfo.city})
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {activeTicket.hotelInfo.checkIn} تا{' '}
                    {activeTicket.hotelInfo.checkOut}
                  </div>
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
