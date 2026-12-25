'use client';

import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import {
  ShoppingBag,
  LayoutDashboard,
  LogOut,
  Compass,
  Play,
  Menu,
  X,
  Package,
  Heart,
  Search,
  Brush,
} from 'lucide-react';
import { CATEGORIES } from '@/lib/shop';
import { useCart } from '@/store/useCart';
import { useWishlist } from '@/store/useWishlist';
import { useSession, signOut } from 'next-auth/react';
import { usePathname, useRouter } from 'next/navigation';

const categoryUrl = (name: string) => `/?category=${encodeURIComponent(name)}`;

/** A link to the shop. If the shop is already open, only its filter changes, which is instant. */
function ShopLink({ href, ...props }: { href: string } & React.ComponentProps<'a'>) {
  const isShopOpen = usePathname() === '/';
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

export default function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [navSearch, setNavSearch] = useState('');
  const { cartItems, toggleCart } = useCart();
  const { items: wishlistItems } = useWishlist();
  const { data: session } = useSession();
  const pathname = usePathname();
  const router = useRouter();

  const isControlCenter = pathname?.startsWith('/dashboard') || pathname?.startsWith('/admin');

  if (isControlCenter) {
    return null;
  }

  const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalWishlist = wishlistItems.length;
  const ordersLink = session
    ? { href: '/orders', label: 'My Orders' }
    : { href: '/orders/track', label: 'Track Order' };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = navSearch.trim();
    router.push(q ? `/?search=${encodeURIComponent(q)}` : '/');
    setIsMenuOpen(false);
  };

  return (
    <nav className="sticky top-0 z-40 w-full glass shadow-xs border-b border-[#EAE3DB] px-4 md:px-8 py-3 transition-all duration-300">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Left: Mobile Menu + Logo */}
        <div className="flex items-center gap-2 md:gap-3 shrink-0">
          <button
            className="lg:hidden flex items-center text-brand-dark hover:text-brand-accent transition-colors"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label="Toggle menu"
          >
            {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>

          <ShopLink href="/" className="flex items-center space-x-2 md:space-x-2.5 group">
            <img
              src="/images/logo.jpg"
              alt="RAAGA Artspace"
              className="w-8 h-8 md:w-10 md:h-10 rounded-full object-cover border border-[#EAE3DB] group-hover:scale-105 transition-transform duration-300"
            />
            <span className="font-serif text-base md:text-2xl tracking-wider md:tracking-widest whitespace-nowrap text-brand-dark font-medium group-hover:text-brand-accent transition-colors duration-300">
              RAAGA <span className="text-brand-accent text-sm md:text-lg">Artspace</span>
            </span>
          </ShopLink>
        </div>

        {/* Center-Right: Myntra-style Search Bar */}
        <form
          onSubmit={handleSearchSubmit}
          className="hidden md:flex flex-grow max-w-md relative items-center"
        >
          <Search className="w-4 h-4 text-brand-dark/45 absolute left-3.5 pointer-events-none" />
          <input
            type="text"
            value={navSearch}
            onChange={(e) => setNavSearch(e.target.value)}
            placeholder="Search for trays, Ganesha, frames..."
            className="w-full bg-brand-light/90 focus:bg-white border border-[#EAE3DB] focus:border-brand-accent rounded-md pl-10 pr-8 py-2 text-xs text-brand-dark placeholder:text-brand-dark/40 focus:outline-hidden transition-all"
          />
          {navSearch && (
            <button
              type="button"
              onClick={() => {
                setNavSearch('');
                router.push('/');
              }}
              aria-label="Clear search"
              className="absolute right-2.5 text-brand-dark/40 hover:text-brand-dark"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </form>

        {/* Right: Auth + Wishlist + Bag */}
        <div className="flex items-center space-x-2 md:space-x-4 shrink-0">
          {session ? (
            <div className="hidden md:flex items-center gap-2.5">
              <span className="text-xs text-brand-dark/65 font-semibold max-w-[100px] truncate">
                Hi, {session.user?.name || 'User'}
              </span>
              <button
                onClick={() => signOut({ callbackUrl: '/' })}
                className="text-[11px] uppercase bg-brand-dark/5 hover:bg-brand-dark/10 px-2.5 py-1.5 rounded-full transition-all flex items-center gap-1 cursor-pointer"
              >
                <LogOut className="w-3 h-3" />
                Logout
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="hidden md:inline-block hover:text-brand-accent transition-colors text-xs font-bold uppercase tracking-wider"
            >
              Login
            </Link>
          )}

          {/* Mobile quick auth */}
          {!session && (
            <Link
              href="/login"
              className="hidden min-[380px]:inline-block md:hidden text-xs font-semibold uppercase text-brand-accent hover:underline"
            >
              LOGIN
            </Link>
          )}

          {/* Orders (on smaller screens this is in the menu) */}
          <Link
            href={ordersLink.href}
            className="hidden lg:block p-1.5 text-brand-dark hover:text-brand-accent transition-colors"
            aria-label={ordersLink.label}
            title={ordersLink.label}
          >
            <Package className="w-5 h-5 stroke-[1.75]" />
          </Link>

          {/* Wishlist Trigger */}
          <Link
            href="/wishlist"
            className="relative p-1.5 text-brand-dark hover:text-brand-accent transition-all duration-300 flex flex-col items-center"
            aria-label="Wishlist"
          >
            <Heart className="w-5 h-5 stroke-[1.75]" />
            {totalWishlist > 0 && (
              <span className="absolute -top-0.5 -right-0.5 bg-brand-dark text-white text-[10px] font-bold w-4.5 h-4.5 rounded-full flex items-center justify-center">
                {totalWishlist}
              </span>
            )}
          </Link>

          {/* Bag Trigger */}
          <button
            onClick={() => toggleCart(true)}
            className="relative p-1.5 text-brand-dark hover:text-brand-accent transition-all duration-300 focus:outline-hidden cursor-pointer"
            aria-label="Shopping Bag"
          >
            <ShoppingBag className="w-5 h-5 stroke-[1.75]" />
            {totalItems > 0 && (
              <span className="absolute -top-0.5 -right-0.5 bg-brand-accent text-white text-[10px] font-bold w-4.5 h-4.5 rounded-full flex items-center justify-center">
                {totalItems}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Category & Page Links (Desktop) */}
      <div className="hidden lg:flex max-w-7xl mx-auto items-center space-x-7 pt-3 text-xs font-bold tracking-wider uppercase text-brand-dark/80">
        <ShopLink href="/" className="hover:text-brand-accent transition-colors">
          Shop All
        </ShopLink>
        {CATEGORIES.map((name) => (
          <ShopLink key={name} href={categoryUrl(name)} className="hover:text-brand-accent transition-colors">
            {name}
          </ShopLink>
        ))}
        <Link href="/custom-orders" className="hover:text-brand-accent transition-colors">
          Custom Orders
        </Link>
        <Link href="/blog" className="hover:text-brand-accent transition-colors flex items-center gap-1">
          <Play className="w-3.5 h-3.5" />
          Blog
        </Link>
        <Link href="/about" className="hover:text-brand-accent transition-colors">
          About
        </Link>
        {(session?.user as any)?.role === 'ADMIN' && (
          <Link
            href="/dashboard"
            className="hover:text-brand-accent transition-colors flex items-center gap-1 text-brand-accent"
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            Control
          </Link>
        )}
      </div>

      {/* Mobile Search Bar */}
      <form onSubmit={handleSearchSubmit} className="mt-2.5 md:hidden relative flex items-center">
        <Search className="w-4 h-4 text-brand-dark/45 absolute left-3 pointer-events-none" />
        <input
          type="text"
          value={navSearch}
          onChange={(e) => setNavSearch(e.target.value)}
          placeholder="Search trays, Ganesha, frames..."
          className="w-full bg-brand-light border border-[#EAE3DB] rounded-md pl-9 pr-4 py-2 text-xs text-brand-dark placeholder:text-brand-dark/40 focus:outline-hidden focus:border-brand-accent"
        />
      </form>

      {/* Mobile Navigation Drawer. The blur of the bar would keep it inside the bar, so it goes
          into the body instead. */}
      {isMenuOpen && createPortal(
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs lg:hidden z-50">
          <div className="bg-white w-72 h-full shadow-xl p-6 flex flex-col space-y-4 overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#EAE3DB] pb-3">
              <span className="font-serif text-lg text-brand-dark">RAAGA Artspace</span>
              <button
                className="text-brand-dark"
                onClick={() => setIsMenuOpen(false)}
                aria-label="Close menu"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <ShopLink
              href="/"
              className="flex items-center space-x-2.5 py-1 hover:text-brand-accent font-medium"
              onClick={() => setIsMenuOpen(false)}
            >
              <Compass className="w-4 h-4" />
              <span>Shop All</span>
            </ShopLink>
            <div className="pl-6 flex flex-col space-y-2 text-sm text-brand-dark/75">
              {CATEGORIES.map((cat) => (
                <ShopLink
                  key={cat}
                  href={categoryUrl(cat)}
                  onClick={() => setIsMenuOpen(false)}
                  className="hover:text-brand-accent"
                >
                  {cat}
                </ShopLink>
              ))}
            </div>
            <Link
              href="/custom-orders"
              className="flex items-center space-x-2.5 py-1 hover:text-brand-accent font-medium"
              onClick={() => setIsMenuOpen(false)}
            >
              <Brush className="w-4 h-4" />
              <span>Custom Orders</span>
            </Link>
            <Link
              href="/wishlist"
              className="flex items-center space-x-2.5 py-1 hover:text-brand-accent font-medium"
              onClick={() => setIsMenuOpen(false)}
            >
              <Heart className="w-4 h-4" />
              <span>Wishlist ({totalWishlist})</span>
            </Link>
            <Link
              href="/blog"
              className="flex items-center space-x-2.5 py-1 hover:text-brand-accent font-medium"
              onClick={() => setIsMenuOpen(false)}
            >
              <Play className="w-4 h-4" />
              <span>Blog & Reels</span>
            </Link>
            <Link
              href="/about"
              className="flex items-center space-x-2.5 py-1 hover:text-brand-accent font-medium"
              onClick={() => setIsMenuOpen(false)}
            >
              <Compass className="w-4 h-4" />
              <span>About Raaga Artspace</span>
            </Link>
            <Link
              href={ordersLink.href}
              className="flex items-center space-x-2.5 py-1 hover:text-brand-accent font-medium"
              onClick={() => setIsMenuOpen(false)}
            >
              <Package className="w-4 h-4" />
              <span>{ordersLink.label}</span>
            </Link>
            {(session?.user as any)?.role === 'ADMIN' && (
              <Link
                href="/dashboard"
                className="flex items-center space-x-2.5 py-1 text-brand-accent font-bold"
                onClick={() => setIsMenuOpen(false)}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>RAAGA Control</span>
              </Link>
            )}
            <div className="pt-4 border-t border-[#EAE3DB] mt-auto">
              {session ? (
                <button
                  onClick={() => {
                    signOut({ callbackUrl: '/' });
                    setIsMenuOpen(false);
                  }}
                  className="flex items-center space-x-2 text-brand-dark hover:text-brand-accent font-medium"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              ) : (
                <Link
                  href="/login"
                  className="flex items-center space-x-2 text-brand-accent font-bold"
                  onClick={() => setIsMenuOpen(false)}
                >
                  <span>Login / Sign Up</span>
                </Link>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </nav>
  );
}
