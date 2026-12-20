import type { Metadata, Viewport } from 'next';
import { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'ورود و مدیریت تیکتینگ ادمین | زروان تریپ ',
  description: 'سامانه امن مدیریت تیکت‌ها و پشتیبانی آنلاین زروان تریپ  (ویژه مدیران)',
  robots: {
    index: false,
    follow: false,
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
};

export default function AdminsTicketingsLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="fixed inset-0 h-dvh w-dvw overflow-hidden bg-[#0A0E1A] text-slate-100 font-sans overscroll-none touch-manipulation">
      {children}
    </div>
  );
}
