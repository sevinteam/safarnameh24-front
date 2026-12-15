import { redirect } from 'next/navigation';
import { SITE_URL } from '@/lib/seo';

type Props = {
  params: Promise<{
    slug: string;
  }>;
};

export default async function TourismMagazineDetail({ params }: Props) {
  const { slug } = await params;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'خانه', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'مجله گردشگری', item: `${SITE_URL}/blog` },
      { '@type': 'ListItem', position: 3, name: slug, item: `${SITE_URL}/blog/${slug}` },
    ],
  };

  return (
    <main className="container mx-auto px-4 py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* Article detail page */}
    </main>
  );
}
