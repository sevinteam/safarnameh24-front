'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import SearchBarTrigger from './SearchBarTrigger';

const SearchBarContent = dynamic(() => import('./SearchBarContent'), {
  ssr: false,
});

// -----------------------------------------------

export default function SearchBar() {
  const [isOpen, setOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);

  return (
    <>
      <SearchBarTrigger
        setDialogOpen={() => {
          setHasOpened(true);
          setOpen(true);
        }}
      />
      {(hasOpened || isOpen) && (
        <SearchBarContent
          isOpen={isOpen}
          setDialogClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
