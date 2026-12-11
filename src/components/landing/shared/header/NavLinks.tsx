import NavLink from './NavLink';
import { useQuery } from '@tanstack/react-query';
import { generalInstance } from '@/utils/services';
import { Skeleton } from '@/components/ui/skeleton';

export type Data = {
  page: {
    title: string;
    page: string;
    path: string;
  };
  order: number;
  title: string;
};

// --------------------------------------

export const FALLBACK_NAV_LINKS: Data[] = [
  {
    order: 1,
    title: 'صفحه اصلی',
    page: { title: 'صفحه اصلی', page: 'home', path: '/' },
  },
  {
    order: 2,
    title: 'هتل‌ها',
    page: { title: 'هتل‌ها', page: 'hotel', path: '/hotel' },
  },
  {
    order: 3,
    title: 'قوانین و مقررات',
    page: { title: 'قوانین و مقررات', page: 'rules', path: '/rules' },
  },
  {
    order: 4,
    title: 'درباره ما',
    page: { title: 'درباره ما', page: 'about-us', path: '/about-us' },
  },
  {
    order: 5,
    title: 'تماس با ما',
    page: { title: 'تماس با ما', page: 'contact-us', path: '/contact-us' },
  },
];

export default function NavLinks() {
  const {
    data: rawData,
    isPending,
    isError,
  } = useQuery<any>({
    queryKey: ['header-menus'],
    queryFn: async () => {
      const response = await generalInstance.get('/config/header-menus/');
      return response.data;
    },
  });

  const data = Array.isArray(rawData?.data)
    ? rawData.data
    : Array.isArray(rawData)
      ? rawData
      : [];

  const navItems: Data[] =
    !isPending && (isError || data.length === 0) ? FALLBACK_NAV_LINKS : data;

  return (
    <nav className="flex-center">
      {isPending ? (
        <div className="flex-center gap-4">
          {Array(5)
            .fill(null)
            .map((_, index) => (
              <Skeleton key={index} className="h-6 w-20" />
            ))}
        </div>
      ) : (
        navItems.map((item: Data, index: number) => (
          <NavLink key={index} href={item.page.path}>
            {item.title}
          </NavLink>
        ))
      )}
    </nav>
  );
}
