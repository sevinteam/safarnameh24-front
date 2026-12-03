'use client';

import { FormEvent, ReactNode, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Home,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Phone,
  RotateCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from '@/components/ui/input-otp';
import { convertToEnglishDigits } from '@/utils';
import { generalInstance } from '@/utils/services';
import { axiosInstance } from '@/utils/axios';
import {
  extractTokensFromResponse,
  saveAuthTokens,
  setAuthCookies,
} from '@/utils/authCookies';
import {
  isValidIranMobileSuffix,
  logoutAdminSession,
  normalizeIranMobileSuffix,
  toPersianDigits,
  verifyAdminSession,
} from '@/lib/adminSession';

type LoginStep = 'checking' | 'phone' | 'otp' | 'verifying_admin' | 'forbidden_session' | 'success';

const MAX_OTP_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 60;
const RESEND_SECONDS = 65;

export default function AdminTicketingLoginPage(): ReactNode {
  const router = useRouter();

  const [step, setStep] = useState<LoginStep>('checking');
  const [phoneSuffix, setPhoneSuffix] = useState<string>('');
  const [otp, setOtp] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [infoMsg, setInfoMsg] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);

  const [resendTimer, setResendTimer] = useState<number>(0);
  const [failedOtpAttempts, setFailedOtpAttempts] = useState<number>(0);
  const [lockoutTimer, setLockoutTimer] = useState<number>(0);

  const runInitialSessionCheck = useCallback(async () => {
    setStep('checking');
    setErrorMsg('');
    const result = await verifyAdminSession();

    if (result.status === 'authorized') {
      setStep('success');
      router.replace('/admins/ticketings');
      return;
    }

    if (result.status === 'forbidden') {
      setStep('forbidden_session');
      setErrorMsg(result.message);
      return;
    }

    setStep('phone');
  }, [router]);

  useEffect(() => {
    runInitialSessionCheck();
  }, [runInitialSessionCheck]);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const id = setInterval(() => {
      setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [resendTimer]);

  useEffect(() => {
    if (lockoutTimer <= 0) return;
    const id = setInterval(() => {
      setLockoutTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [lockoutTimer]);

  const handleRequestOtp = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (isSubmitting || lockoutTimer > 0) return;

    const clean = normalizeIranMobileSuffix(phoneSuffix);
    if (!isValidIranMobileSuffix(clean)) {
      setErrorMsg(
        'شماره همراه باید ۱۰ رقم باشد و با ۹ شروع شود (مثال: ۰۹۱۲۳۴۵۶۷۸۹).',
      );
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');
    setInfoMsg('');

    try {
      await generalInstance.post('/auth/', { phone: `0${clean}` });
      setPhoneSuffix(clean);
      setOtp('');
      setFailedOtpAttempts(0);
      setResendTimer(RESEND_SECONDS);
      setInfoMsg('کد تایید ۴ رقمی به شماره ادمین ارسال شد.');
      setStep('otp');
    } catch (err: unknown) {
      const axiosErr = err as {
        response?: { status?: number; data?: Record<string, unknown> };
      };
      const status = axiosErr?.response?.status;
      const data = axiosErr?.response?.data;
      const serverMsg =
        (typeof data?.detail === 'string' && data.detail) ||
        (typeof data?.message === 'string' && data.message) ||
        (typeof data?.error === 'string' && data.error) ||
        (Array.isArray(data?.phone) && typeof data.phone[0] === 'string'
          ? data.phone[0]
          : '');

      if (
        serverMsg &&
        (serverMsg.includes('قبلاً') || serverMsg.includes('وارد شده‌اید'))
      ) {
        const session = await verifyAdminSession();
        if (session.status === 'authorized') {
          setStep('success');
          router.replace('/admins/ticketings');
          return;
        }
        if (session.status === 'forbidden') {
          setStep('forbidden_session');
          setErrorMsg(session.message);
          return;
        }
      }

      if (status === 429) {
        setLockoutTimer(LOCKOUT_SECONDS);
        setErrorMsg(
          'تعداد درخواست‌های ارسال کد بیش از حد مجاز بوده است. لطفاً ۶۰ ثانیه صبر کنید.',
        );
      } else if (status === 502 || status === 504) {
        setErrorMsg(
          'سرور احراز هویت در دسترس نیست. لطفاً چند لحظه دیگر مجدداً تلاش نمایید.',
        );
      } else if (status === 403) {
        setErrorMsg(
          serverMsg ||
            'ارسال کد برای این شماره مجاز نیست یا دسترسی محدود شده است.',
        );
      } else {
        setErrorMsg(
          serverMsg || 'ارسال کد تایید با خطا مواجه شد. لطفاً مجدداً تلاش کنید.',
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendTimer > 0 || isSubmitting || lockoutTimer > 0) return;
    const clean = normalizeIranMobileSuffix(phoneSuffix);
    if (!isValidIranMobileSuffix(clean)) {
      setStep('phone');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');
    try {
      await generalInstance.post('/auth/', { phone: `0${clean}` });
      setOtp('');
      setResendTimer(RESEND_SECONDS);
      setInfoMsg('کد تایید جدید ارسال شد.');
    } catch {
      setErrorMsg('ارسال مجدد کد با مشکل مواجه شد. لطفاً دوباره امتحان کنید.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = useCallback(
    async (submittedCode?: string) => {
      const codeToVerify = convertToEnglishDigits(submittedCode ?? otp).replace(
        /[^\d]/g,
        '',
      );
      if (isSubmitting || lockoutTimer > 0) return;

      if (codeToVerify.length !== 4) {
        setErrorMsg('لطفاً کد تایید ۴ رقمی را کامل وارد نمایید.');
        return;
      }

      const clean = normalizeIranMobileSuffix(phoneSuffix);
      if (!isValidIranMobileSuffix(clean)) {
        setStep('phone');
        setErrorMsg('شماره همراه نامعتبر است.');
        return;
      }

      setIsSubmitting(true);
      setErrorMsg('');
      setInfoMsg('');

      try {
        const res = await axiosInstance({
          method: 'POST',
          url: '/token/',
          data: { phone: `0${clean}`, otp: codeToVerify },
        });

        const payload = res?.data || res;
        const { access, refresh } = extractTokensFromResponse(payload);
        saveAuthTokens({ access, refresh });
        setAuthCookies();

        setStep('verifying_admin');
        const adminCheck = await verifyAdminSession();

        if (adminCheck.status === 'authorized') {
          setStep('success');
          router.replace('/admins/ticketings');
          return;
        }

        if (adminCheck.status === 'forbidden') {
          // Security critical: immediately revoke non-admin session on the admin portal
          await logoutAdminSession();
          setOtp('');
          setStep('phone');
          setErrorMsg(
            'دسترسی غیرمجاز (۴۰۳): شماره واردشده متعلق به کاربر عادی است و مجوز ادمین تیکتینگ ندارد. ورود فقط برای مدیران مجاز است.',
          );
          return;
        }

        setStep('otp');
        setErrorMsg(adminCheck.message);
      } catch (err: unknown) {
        const axiosErr = err as {
          response?: { status?: number; data?: Record<string, unknown> };
        };
        const status = axiosErr?.response?.status;
        const data = axiosErr?.response?.data;
        const serverMsg =
          (typeof data?.detail === 'string' && data.detail) ||
          (typeof data?.message === 'string' && data.message) ||
          (typeof data?.error === 'string' && data.error) ||
          '';

        const nextFailures = failedOtpAttempts + 1;
        setFailedOtpAttempts(nextFailures);
        setOtp('');

        if (status === 429 || nextFailures >= MAX_OTP_ATTEMPTS) {
          setLockoutTimer(LOCKOUT_SECONDS);
          setFailedOtpAttempts(0);
          setErrorMsg(
            'تعداد تلاش‌های ناموفق به حد مجاز رسید. به دلایل امنیتی ۶۰ ثانیه صبر کنید.',
          );
        } else if (status === 403) {
          await logoutAdminSession();
          setStep('phone');
          setErrorMsg(
            'دسترسی غیرمجاز: این حساب کاربری سطح دسترسی ادمین ندارد.',
          );
        } else {
          setErrorMsg(
            serverMsg ||
              `کد تایید نامعتبر یا منقضی است (تلاش ${toPersianDigits(nextFailures)} از ${toPersianDigits(MAX_OTP_ATTEMPTS)}).`,
          );
        }
      } finally {
        setIsSubmitting(false);
      }
    },
    [failedOtpAttempts, isSubmitting, lockoutTimer, otp, phoneSuffix, router],
  );

  const handleLogoutCurrentSession = async () => {
    setIsLoggingOut(true);
    await logoutAdminSession();
    setIsLoggingOut(false);
    setErrorMsg('');
    setInfoMsg('حساب قبلی با موفقیت خارج شد. اکنون با شماره ادمین وارد شوید.');
    setStep('phone');
  };

  const formattedTime = `${toPersianDigits(String(Math.floor(resendTimer / 60)).padStart(2, '0'))}:${toPersianDigits(String(resendTimer % 60).padStart(2, '0'))}`;

  return (
    <main
      dir="rtl"
      className="relative flex h-dvh w-dvw items-center justify-center overflow-y-auto bg-[#070B14] px-4 py-6 text-slate-100 overscroll-none touch-manipulation"
    >
      {/* Subtle architectural grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top,_rgba(37,99,235,0.16),_transparent_52%),linear-gradient(to_bottom,_rgba(15,23,42,0.5),_#070B14)]"
      />

      <div className="relative z-10 w-full max-w-md">
        {/* Top brand & security pill */}
        <div className="mb-6 flex items-center justify-between px-1">
          <div className="flex items-center gap-2.5">
            <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 text-xs font-black text-white shadow-lg shadow-blue-600/25">
              ZT
            </div>
            <div>
              <h1 className="text-sm font-black text-white">
                زروان تریپ ۲۴ · بخش مدیریت
              </h1>
              <p className="text-[11px] font-medium text-slate-400">
                سامانه امن تیکتینگ و پاسخگویی ادمین‌ها
              </p>
            </div>
          </div>

          <Link
            href="/"
            className="flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 text-xs font-semibold text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <Home className="size-3.5" />
            <span>سایت</span>
          </Link>
        </div>

        {/* Main Card */}
        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#0F1629]/95 shadow-2xl shadow-black/50 backdrop-blur-xl">
          {/* Security status strip */}
          <div className="flex items-center justify-between border-b border-white/10 bg-[#131C33] px-5 py-3 text-[11px] font-semibold text-slate-300">
            <span className="flex items-center gap-1.5 text-emerald-400">
              <ShieldCheck className="size-4 shrink-0" />
              <span>احراز هویت دو مرحله‌ای با تایید سرور</span>
            </span>
            <span className="font-mono text-[10px] text-slate-400" dir="ltr">
              ADMIN ONLY
            </span>
          </div>

          <div className="p-6 sm:p-7">
            <AnimatePresence mode="wait">
              {step === 'checking' && (
                <motion.div
                  key="checking"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                  className="flex flex-col items-center py-10 text-center"
                >
                  <Loader2 className="mb-4 size-9 animate-spin text-blue-400" />
                  <h2 className="text-sm font-bold text-white">
                    در حال بررسی نشست و سطح دسترسی ادمین...
                  </h2>
                  <p className="mt-1.5 text-xs text-slate-400">
                    لطفاً چند لحظه منتظر بمانید.
                  </p>
                </motion.div>
              )}

              {step === 'verifying_admin' && (
                <motion.div
                  key="verifying"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                  className="flex flex-col items-center py-10 text-center"
                >
                  <ShieldCheck className="mb-4 size-10 animate-pulse text-emerald-400" />
                  <h2 className="text-sm font-bold text-white">
                    در حال استعلام مجوز مدیریت از سرور...
                  </h2>
                  <p className="mt-1.5 text-xs text-slate-400">
                    تنها شماره‌های ثبت‌شده به‌عنوان ادمین اجازه ورود دارند.
                  </p>
                </motion.div>
              )}

              {step === 'success' && (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex flex-col items-center py-10 text-center"
                >
                  <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
                    <CheckCircle2 className="size-8" />
                  </div>
                  <h2 className="text-base font-black text-white">
                    هویت ادمین تایید شد
                  </h2>
                  <p className="mt-1.5 text-xs text-slate-400">
                    در حال انتقال امن به میز کار تیکت‌ها...
                  </p>
                </motion.div>
              )}

              {step === 'forbidden_session' && (
                <motion.div
                  key="forbidden"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                  className="space-y-5"
                >
                  <div className="flex flex-col items-center text-center">
                    <div className="mb-3 flex size-14 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400 ring-1 ring-rose-500/30">
                      <ShieldAlert className="size-7" />
                    </div>
                    <h2 className="text-base font-black text-white">
                      دسترسی غیرمجاز (فقط مخصوص ادمین)
                    </h2>
                    <p className="mt-2 text-xs leading-6 text-slate-300">
                      {errorMsg ||
                        'شما هم‌اکنون با یک حساب کاربری عادی وارد سایت شده‌اید. کاربران عادی اجازه ورود به پنل تیکتینگ ادمین را ندارند.'}
                    </p>
                  </div>

                  <div className="flex flex-col gap-2.5 pt-2">
                    <button
                      type="button"
                      disabled={isLoggingOut}
                      onClick={handleLogoutCurrentSession}
                      className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 text-xs font-bold text-white transition-colors hover:bg-rose-500 disabled:opacity-60"
                    >
                      {isLoggingOut ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <LogOut className="size-4" />
                      )}
                      <span>خروج از حساب فعلی و ورود با شماره ادمین</span>
                    </button>

                    <Link
                      href="/"
                      className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 text-xs font-bold text-slate-300 transition-colors hover:bg-white/10"
                    >
                      <Home className="size-4" />
                      <span>بازگشت به صفحه اصلی</span>
                    </Link>
                  </div>
                </motion.div>
              )}

              {step === 'phone' && (
                <motion.form
                  key="phone"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.18 }}
                  onSubmit={handleRequestOtp}
                  className="space-y-5"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-blue-400">
                      <Lock className="size-4" />
                      <span className="text-xs font-bold">
                        ورود اختصاصی مدیران پشتیبانی
                      </span>
                    </div>
                    <h2 className="text-lg font-black text-white">
                      ورود با شماره همراه ادمین
                    </h2>
                    <p className="text-xs leading-6 text-slate-400">
                      شماره موبایل ثبت‌شده برای حساب ادمین خود را وارد کنید تا کد
                      تایید پیامکی ارسال شود.
                    </p>
                  </div>

                  {infoMsg && (
                    <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-300">
                      {infoMsg}
                    </div>
                  )}

                  {errorMsg && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-3 text-xs font-medium leading-5 text-rose-300"
                    >
                      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-rose-400" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="admin-phone-input"
                      className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-300"
                    >
                      <Phone className="size-3.5 text-blue-400" />
                      <span>شماره موبایل ادمین</span>
                    </label>

                    <div
                      dir="ltr"
                      className={`flex h-12 w-full items-center overflow-hidden rounded-xl border bg-[#151F38] transition-colors focus-within:border-blue-500 ${
                        errorMsg ? 'border-rose-500/50' : 'border-white/10'
                      }`}
                    >
                      <span className="flex h-full items-center border-r border-white/10 bg-[#10182C] px-3.5 font-mono text-sm font-bold text-slate-400">
                        +98
                      </span>
                      <input
                        id="admin-phone-input"
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel-national"
                        placeholder="9123456789"
                        value={phoneSuffix}
                        onChange={(e) => {
                          setErrorMsg('');
                          setPhoneSuffix(
                            normalizeIranMobileSuffix(e.target.value),
                          );
                        }}
                        className="h-full w-full bg-transparent px-4 font-mono text-[16px] tracking-[0.18em] text-white placeholder:tracking-normal placeholder:text-slate-500 focus:outline-none touch-manipulation"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting || lockoutTimer > 0}
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-xs font-black text-white shadow-lg shadow-blue-600/25 transition-all hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="size-4 animate-spin" />
                        <span>در حال ارسال کد تایید...</span>
                      </>
                    ) : lockoutTimer > 0 ? (
                      <span>
                        محدودیت امنیتی ({toPersianDigits(lockoutTimer)} ثانیه)
                      </span>
                    ) : (
                      <>
                        <span>دریافت کد تایید و ادامه</span>
                        <ArrowLeft className="size-4" />
                      </>
                    )}
                  </button>
                </motion.form>
              )}

              {step === 'otp' && (
                <motion.form
                  key="otp"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  transition={{ duration: 0.18 }}
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleVerifyOtp();
                  }}
                  className="space-y-5"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-blue-400">
                      <KeyRound className="size-4" />
                      <span className="text-xs font-bold">
                        مرحله دوم · تایید پیامکی
                      </span>
                    </div>
                    <h2 className="text-lg font-black text-white">
                      کد تایید ۴ رقمی را وارد کنید
                    </h2>
                    <p className="text-xs leading-6 text-slate-400">
                      کد ارسال‌شده به شماره{' '}
                      <span
                        dir="ltr"
                        className="mx-1 font-mono font-bold text-slate-200"
                      >
                        0{phoneSuffix}
                      </span>{' '}
                      را وارد نمایید.
                    </p>
                  </div>

                  {infoMsg && !errorMsg && (
                    <div className="rounded-xl border border-blue-500/25 bg-blue-500/10 px-3.5 py-2.5 text-xs font-medium text-blue-300">
                      {infoMsg}
                    </div>
                  )}

                  {errorMsg && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-3 text-xs font-medium leading-5 text-rose-300"
                    >
                      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-rose-400" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  <div
                    dir="ltr"
                    className="flex flex-col items-center gap-4 pt-1"
                  >
                    <InputOTP
                      maxLength={4}
                      pattern="^[0-9۰-۹]+$"
                      value={otp}
                      disabled={isSubmitting || lockoutTimer > 0}
                      className="text-[16px]"
                      onChange={(val) => {
                        setErrorMsg('');
                        const normalized = convertToEnglishDigits(val).replace(
                          /[^\d]/g,
                          '',
                        );
                        setOtp(normalized);
                      }}
                      onComplete={(val) => handleVerifyOtp(val)}
                    >
                      <InputOTPGroup className="gap-2.5">
                        {[0, 1, 2, 3].map((idx) => (
                          <InputOTPSlot
                            key={idx}
                            index={idx}
                            className={`h-13 w-13 rounded-xl border bg-[#151F38] font-mono text-[18px] font-bold text-white ${
                              errorMsg
                                ? 'border-rose-500/60'
                                : 'border-white/15'
                            }`}
                          />
                        ))}
                      </InputOTPGroup>
                    </InputOTP>

                    <div className="flex w-full items-center justify-between text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setErrorMsg('');
                          setInfoMsg('');
                          setOtp('');
                          setStep('phone');
                        }}
                        className="flex items-center gap-1 font-semibold text-slate-400 transition-colors hover:text-white"
                      >
                        <ArrowRight className="size-3.5" />
                        <span>ویرایش شماره</span>
                      </button>

                      {resendTimer > 0 ? (
                        <span className="font-mono text-slate-400 tabular-nums">
                          ارسال مجدد تا {formattedTime}
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={isSubmitting || lockoutTimer > 0}
                          onClick={handleResendOtp}
                          className="flex items-center gap-1 font-bold text-blue-400 transition-colors hover:text-blue-300 disabled:opacity-50"
                        >
                          <RotateCw className="size-3.5" />
                          <span>ارسال مجدد کد</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={
                      isSubmitting || lockoutTimer > 0 || otp.length < 4
                    }
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-xs font-black text-white shadow-lg shadow-blue-600/25 transition-all hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="size-4 animate-spin" />
                        <span>در حال بررسی کد...</span>
                      </>
                    ) : lockoutTimer > 0 ? (
                      <span>
                        قفل امنیتی ({toPersianDigits(lockoutTimer)} ثانیه)
                      </span>
                    ) : (
                      <>
                        <ShieldCheck className="size-4" />
                        <span>ورود به پنل تیکتینگ ادمین</span>
                      </>
                    )}
                  </button>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </section>

        <p className="mt-4 text-center text-[11px] font-medium text-slate-500">
          تمامی درخواست‌ها با احراز هویت سرور و بررسی سطح دسترسی ادمین کنترل می‌شوند.
        </p>
      </div>
    </main>
  );
}
