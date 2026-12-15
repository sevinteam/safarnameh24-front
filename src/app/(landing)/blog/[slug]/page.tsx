import { Metadata } from 'next';
import { SITE_NAME, SITE_URL } from '@/lib/seo';

type Props = {
  params: Promise<{
    slug: string;
  }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: `مقاله ${slug} | وبلاگ ${SITE_NAME}`,
  };
}

export default async function BlogDetailPage({ params }: Props) {
  const { slug } = await params;

  const decodedSlug = decodeURIComponent(slug).replace(/-/g, ' ');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        '@id': `${SITE_URL}/blog/${slug}#article`,
        headline: `راهنمای سفر و اقامت در ${decodedSlug}`,
        inLanguage: 'fa-IR',
        mainEntityOfPage: `${SITE_URL}/blog/${slug}`,
        publisher: {
          '@type': 'Organization',
          name: SITE_NAME,
          url: SITE_URL,
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'خانه', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'مجله گردشگری', item: `${SITE_URL}/blog` },
          { '@type': 'ListItem', position: 3, name: decodedSlug, item: `${SITE_URL}/blog/${slug}` },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: `بهترین زمان برای سفر و رزرو هتل در ${decodedSlug} چه موقع است؟`,
            acceptedAnswer: {
              '@type': 'Answer',
              text: `فصل مناسب سال و تعطیلات بهترین زمان سفر به ${decodedSlug} محسوب می‌شوند. پیشنهاد می‌کنیم پیش از سفر از طریق سفرنامه ۲۴ هتل خود را آنلاین رزرو کنید.`,
            },
          },
          {
            '@type': 'Question',
            name: `چگونه می‌توانم هتل‌های ارزان‌قیمت ${decodedSlug} را در سفرنامه ۲۴ پیدا کنم؟`,
            acceptedAnswer: {
              '@type': 'Answer',
              text: `با استفاده از فیلترهای قیمت، ستاره و تخفیف‌های لحظه آخری در سامانه سفرنامه ۲۴ می‌توانید مناسب‌ترین و ارزان‌ترین هتل‌ها را رزرو نمایید.`,
            },
          },
        ],
      },
    ],
  };

  return (
    <main className="container mx-auto px-4 py-12 text-center text-zinc-400">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* مقاله و سوالات متداول همراه با اسکیمای کامل */}
    </main>
  );
}
