'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { useUserAccountContext } from '@/context/UserAccountContext';

const UserAccountModal = dynamic(() => import('./UserAccountModal'), {
  ssr: false,
});

export default function UserAccount() {
  const { isOpen } = useUserAccountContext();
  const [hasOpened, setHasOpened] = useState(false);

  useEffect(() => {
    if (isOpen && !hasOpened) {
      setHasOpened(true);
    }
  }, [isOpen, hasOpened]);

  if (!hasOpened && !isOpen) {
    return null;
  }

  return <UserAccountModal />;
}
