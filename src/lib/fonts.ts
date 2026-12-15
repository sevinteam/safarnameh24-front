import localFont from 'next/font/local';

export const iranSansFont = localFont({
  src: [
    {
      path: '../../public/font/woff2/IRANSansX-ThinD4.woff2',
      weight: '100',
      style: 'normal',
    },
    {
      path: '../../public/font/woff2/IRANSansX-UltraLightD4.woff2',
      weight: '200',
      style: 'normal',
    },
    {
      path: '../../public/font/woff2/IRANSansX-LightD4.woff2',
      weight: '300',
      style: 'normal',
    },
    {
      path: '../../public/font/woff2/IRANSansX-RegularD4.woff2',
      weight: '400',
      style: 'normal',
    },
    {
      path: '../../public/font/woff2/IRANSansX-MediumD4.woff2',
      weight: '500',
      style: 'normal',
    },
    {
      path: '../../public/font/woff2/IRANSansX-DemiBoldD4.woff2',
      weight: '600',
      style: 'normal',
    },
    {
      path: '../../public/font/woff2/IRANSansX-BoldD4.woff2',
      weight: '700',
      style: 'normal',
    },
    {
      path: '../../public/font/woff2/IRANSansX-ExtraBoldD4.woff2',
      weight: '800',
      style: 'normal',
    },
    {
      path: '../../public/font/woff2/IRANSansX-BlackD4.woff2',
      weight: '900',
      style: 'normal',
    },
  ],
  variable: '--font-sans',
  display: 'swap',
});
