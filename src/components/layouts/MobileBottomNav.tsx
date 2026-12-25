'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Heart, Home, Play, ShoppingBag, Store } from 'lucide-react';
import { useCart } from '@/store/useCart';
import { useWishlist } from '@/store/useWishlist';

const LINKS = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/shop', label: 'Shop', icon: Store },
  { href: '/blog', label: 'Videos', icon: Play },
  { href: '/wishlist', label: 'Wishlist', icon: Heart },
];

const ITEM = 'flex flex-col items-center justify-center gap-0.5 text-xs font-medium cursor-pointer';

export default function MobileBottomNav() {
  const pathname = usePathname() ?? '';
  const { cartItems, toggleCart } = useCart();
  const { items: wishlistItems } = useWishlist();

  // Product pages have their price and "Add to bag" here instead. The checkout needs the space.
  if (['/dashboard', '/admin', '/artworks', '/checkout'].some((path) => pathname.startsWith(path))) return null;

  const itemsInBag = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 grid h-[calc(3.75rem+env(safe-area-inset-bottom))] grid-cols-5 border-t border-edge bg-white px-1 pb-[env(safe-area-inset-bottom)] text-ink md:hidden"
    >
      {LINKS.map(({ href, label, icon }) => {
        const isCurrent = href === '/' ? pathname === '/' : pathname.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={isCurrent ? 'page' : undefined} className={ITEM}>
            <TabIcon icon={icon} isCurrent={isCurrent} count={href === '/wishlist' ? wishlistItems.length : 0} />
            {label}
          </Link>
        );
      })}
      <button type="button" onClick={() => toggleCart(true)} aria-label="Open shopping bag" className={ITEM}>
        <TabIcon icon={ShoppingBag} count={itemsInBag} />
        Bag
      </button>
    </nav>
  );
}

interface TabIconProps {
  icon: React.ElementType;
  isCurrent?: boolean;
  count: number;
}

function TabIcon({ icon: Icon, isCurrent = false, count }: TabIconProps) {
  return (
    <span
      className={`relative flex h-7 w-13 items-center justify-center rounded-full transition-colors ${isCurrent ? 'bg-turmeric' : ''}`}
    >
      <Icon className="h-[1.35rem] w-[1.35rem]" />
      {count > 0 && (
        <span
          key={count}
          className="pop absolute -top-1 right-1 min-w-[1.15rem] rounded-full bg-kumkum px-1 text-center text-xs font-bold leading-[1.15rem] text-white"
        >
          {count}
        </span>
      )}
    </span>
  );
}
