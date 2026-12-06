import { notFound } from 'next/navigation';
import { getDocsAuthStatus, isLocalDocsAllowed } from '@/lib/docs-auth';
import { DocsPortal } from '@/components/docs/DocsPortal';

export const dynamic = 'force-dynamic';

export default async function LocalDocsPage() {
  if (!isLocalDocsAllowed()) {
    notFound();
  }

  const { needsSetup, envConfigured } = await getDocsAuthStatus();

  return (
    <DocsPortal
      initialNeedsSetup={needsSetup}
      envConfigured={envConfigured}
    />
  );
}
