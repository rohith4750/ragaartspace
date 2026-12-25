'use client';

import React, { useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { flushSync } from 'react-dom';
import { signOut, useSession } from 'next-auth/react';
import { Heart, LogOut, Menu, Package, Search, ShoppingBag, UserRound, X } from 'lucide-react';
import { useCart } from '@/store/useCart';
import { useWishlist } from '@/store/useWishlist';
import PhoneMenu from './PhoneMenu';
import ShopMenu from './ShopMenu';
import letters from './logo-letters.svg';
import styles from './navbar.module.css';

export default function Navbar() {
  const pathname = usePathname();
  const isControlCenter = pathname?.startsWith('/dashboard') || pathname?.startsWith('/admin');
  return isControlCenter ? null : <Bar pathname={pathname ?? ''} />;
}

function Bar({ pathname }: { pathname: string }) {
  const router = useRouter();
  const { data: session } = useSession();
  const { cartItems, toggleCart } = useCart();
  const { items: wishlistItems } = useWishlist();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [search, setSearch] = useState('');
  const searchField = useRef<HTMLInputElement>(null);

  const itemsInBag = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const ordersLink = session
    ? { href: '/orders', label: 'My orders' }
    : { href: '/orders/track', label: 'Track order' };
  const links = [
    { href: '/custom-orders', label: 'Custom orders' },
    { href: '/blog', label: 'Videos' },
    { href: '/about', label: 'Our story' },
    ...(session?.user?.role === 'ADMIN' ? [{ href: '/dashboard', label: 'Control' }] : []),
  ];

  const openSearch = () => {
    // The field has to be there before it can get the focus. iPhones only open the keyboard when
    // that happens in the same tap.
    flushSync(() => setIsSearchOpen(true));
    searchField.current?.focus();
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const query = search.trim();
    router.push(query ? `/shop?search=${encodeURIComponent(query)}` : '/shop');
    setIsSearchOpen(false);
  };

  return (
    <header className={styles.header}>
      <div className="wrap relative flex h-(--bar) items-center gap-1 lg:gap-3 xl:gap-5">
        <button
          type="button"
          onClick={() => setIsMenuOpen(true)}
          aria-label="Open menu"
          className={`${styles.icon} -ml-2.5 flex lg:hidden`}
        >
          <Menu className="h-6 w-6" />
        </button>

        <Link href="/" className="shrink-0 py-2">
          <Image
            src={letters}
            alt="Raaga Artspace, home"
            loading="eager"
            fetchPriority="high"
            className="h-[2.1rem] w-auto lg:h-[2.9rem]"
          />
        </Link>

        <nav aria-label="Main" className="hidden h-full items-center lg:flex xl:gap-1 xl:pl-2">
          <ShopMenu isCurrent={pathname.startsWith('/shop')} />
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname.startsWith(href) ? 'page' : undefined}
              className={styles.link}
            >
              {label}
            </Link>
          ))}
        </nav>

        {/* On a phone the search covers the bar while it is open. */}
        <form
          onSubmit={handleSearch}
          role="search"
          className={`${styles.search} ${isSearchOpen ? 'flex' : 'hidden md:flex'}`}
        >
          <Search className="pointer-events-none absolute left-7 h-5 w-5 text-ink/60 md:left-3.5" />
          <input
            ref={searchField}
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search the shop"
            placeholder="Search trays, Ganesha, frames"
            className="h-11 w-full rounded-full bg-rice pl-11 pr-4 text-base text-ink placeholder:text-ink/60"
          />
          <button
            type="button"
            onClick={() => setIsSearchOpen(false)}
            aria-label="Close search"
            className={`${styles.icon} flex md:hidden`}
          >
            <X className="h-6 w-6" />
          </button>
        </form>

        <div className="ml-auto flex shrink-0 items-center md:ml-0">
          <button
            type="button"
            onClick={openSearch}
            aria-label="Search"
            className={`${styles.icon} flex md:hidden`}
          >
            <Search className="h-6 w-6" />
          </button>
          <Link
            href={ordersLink.href}
            aria-label={ordersLink.label}
            title={ordersLink.label}
            className={`${styles.icon} hidden lg:flex`}
          >
            <Package className="h-6 w-6" />
          </Link>
          <Link href="/wishlist" aria-label="Wishlist" title="Wishlist" className={`${styles.icon} flex`}>
            <Heart className="h-6 w-6" />
            <Count of={wishlistItems.length} />
          </Link>
          <button
            type="button"
            onClick={() => toggleCart(true)}
            aria-label="Shopping bag"
            title="Shopping bag"
            className={`${styles.icon} flex max-lg:-mr-2.5`}
          >
            <ShoppingBag className="h-6 w-6" />
            <Count of={itemsInBag} />
          </button>
          {session ? (
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: '/' })}
              aria-label="Log out"
              title={`Log out ${session.user?.name ?? ''}`}
              className={`${styles.icon} hidden lg:flex`}
            >
              <LogOut className="h-6 w-6" />
            </button>
          ) : (
            <>
              <Link href="/login" className="btn btn-sun ml-3 min-h-11 px-5 max-xl:hidden">
                Log in
              </Link>
              {/* On a tablet on its side there is only space for an icon. */}
              <Link href="/login" aria-label="Log in" title="Log in" className={`${styles.icon} hidden lg:flex xl:hidden`}>
                <UserRound className="h-6 w-6" />
              </Link>
            </>
          )}
        </div>
      </div>

      <PhoneMenu isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} links={[...links, ordersLink]} />
    </header>
  );
}

/** How many things are in the bag or on the wishlist. */
function Count({ of: number }: { of: number }) {
  if (number === 0) return null;
  return (
    // The key makes it pop again when the number changes.
    <span key={number} className={`${styles.count} pop`}>
      {number}
    </span>
  );
}
