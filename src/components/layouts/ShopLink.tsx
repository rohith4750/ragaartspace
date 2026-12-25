'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

/** A link to the shop. If the shop is already open, only its filter changes, which is instant. */
export default function ShopLink({ href, ...props }: { href: string } & React.ComponentProps<'a'>) {
  const isShopOpen = usePathname() === '/shop';
  return (
    <Link
      href={href}
      onNavigate={(e) => {
        if (!isShopOpen) return;
        e.preventDefault();
        window.history.pushState(null, '', href);
        window.scrollTo({ top: 0 });
      }}
      {...props}
    />
  );
}
