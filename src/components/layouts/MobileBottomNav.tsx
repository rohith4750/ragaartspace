'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Play, Info, Heart, ShoppingBag } from 'lucide-react';
import { useCart } from '@/store/useCart';
import { useWishlist } from '@/store/useWishlist';

export default function MobileBottomNav() {
  const pathname = usePathname();
  const { cartItems, toggleCart } = useCart();
  const { items: wishlistItems } = useWishlist();

  const isControlCenter = pathname?.startsWith('/dashboard') || pathname?.startsWith('/admin');
  if (isControlCenter) return null;

  const totalBag = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalWishlist = wishlistItems.length;

  const navItemClass = (active: boolean) =>
    `flex flex-col items-center justify-center gap-0.5 py-1.5 px-2 rounded-lg transition-colors ${
      active ? 'text-brand-accent font-bold' : 'text-brand-dark/70 hover:text-brand-dark'
    }`;

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#EAE3DB] shadow-[0_-4px_20px_rgba(0,0,0,0.06)] px-2 py-1"
    >
      <div className="grid grid-cols-5 items-center max-w-md mx-auto">
        <Link href="/" className={navItemClass(pathname === '/')}>
          <Home className="w-5 h-5" />
          <span className="text-[10px]">Home</span>
        </Link>

        <Link href="/blog" className={navItemClass(pathname?.startsWith('/blog') ?? false)}>
          <Play className="w-5 h-5" />
          <span className="text-[10px]">Blog</span>
        </Link>

        <Link href="/about" className={navItemClass(pathname?.startsWith('/about') ?? false)}>
          <Info className="w-5 h-5" />
          <span className="text-[10px]">About</span>
        </Link>

        <Link
          href="/wishlist"
          className={`relative ${navItemClass(pathname?.startsWith('/wishlist') ?? false)}`}
        >
          <div className="relative">
            <Heart className="w-5 h-5" />
            {totalWishlist > 0 && (
              <span className="absolute -top-1.5 -right-2 bg-brand-dark text-white text-[9px] font-bold min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center">
                {totalWishlist}
              </span>
            )}
          </div>
          <span className="text-[10px]">Wishlist</span>
        </Link>

        <button
          type="button"
          onClick={() => toggleCart(true)}
          className={`relative cursor-pointer ${navItemClass(false)}`}
          aria-label="Open shopping bag"
        >
          <div className="relative">
            <ShoppingBag className="w-5 h-5" />
            {totalBag > 0 && (
              <span className="absolute -top-1.5 -right-2 bg-brand-accent text-white text-[9px] font-bold min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center">
                {totalBag}
              </span>
            )}
          </div>
          <span className="text-[10px]">Bag</span>
        </button>
      </div>
    </nav>
  );
}
