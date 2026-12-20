import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isLocalDocsAllowed } from '@/lib/docs-auth';

export const metadata: Metadata = {
  title: 'مستندات فنی زروان تریپ  (لوکال)',
  robots: {
    index: false,
    follow: false,
  },
};

export default function DocsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isLocalDocsAllowed()) {
    notFound();
  }

  return children;
}
