import type { Metadata, Viewport } from 'next';
import { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'وب‌اپ مدیریت تیکت‌ها | ادمین سفرنامه ۲۴ ',
  description: 'پنل مدیریت و چت بلادرنگ با مسافران و کاربران سفرنامه ۲۴ ',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
};

export default function AdminTicketsLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="fixed inset-0 h-dvh w-dvw overflow-hidden bg-[#0A0E1A] text-slate-100 font-sans select-none overscroll-none touch-manipulation">
      {children}
    </div>
  );
}
