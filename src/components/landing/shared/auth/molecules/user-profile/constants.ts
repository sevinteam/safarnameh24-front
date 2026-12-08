import { Wallet, CalendarCheck, Users, LogOut } from 'lucide-react';

export const items = [
  {
    id: 'wallet',
    label: 'کیف پول',
    icon: Wallet,
    href: '/dashboard/financial/wallet',
  },
  {
    id: 'reservations',
    label: 'رزرو های من',
    icon: CalendarCheck,
    href: '/dashboard/reservations',
  },
  {
    id: 'passengers',
    label: 'لیست مسافران',
    icon: Users,
    href: '/dashboard/passengers',
  },
];
