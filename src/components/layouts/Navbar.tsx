'use client';

import React, { useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { flushSync } from 'react-dom';
import { signOut, useSession } from 'next-auth/react';
import Close from '@mui/icons-material/Close';
import FavoriteBorder from '@mui/icons-material/FavoriteBorder';
import LocalShippingOutlined from '@mui/icons-material/LocalShippingOutlined';
import Logout from '@mui/icons-material/Logout';
import Menu from '@mui/icons-material/Menu';
import PersonOutlined from '@mui/icons-material/PersonOutlined';
import Search from '@mui/icons-material/Search';
import ShoppingBagOutlined from '@mui/icons-material/ShoppingBagOutlined';
import AppBar from '@mui/material/AppBar';
import Badge from '@mui/material/Badge';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import InputBase from '@mui/material/InputBase';
import Tooltip from '@mui/material/Tooltip';
import { hasRole, homeOf, TEAM } from '@/lib/roles';
import { IS_SHOP_ONLY } from '@/lib/site';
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
    ...(!IS_SHOP_ONLY && hasRole(session?.user?.role, TEAM) ? [{ href: homeOf(session?.user?.role), label: 'Control' }] : []),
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
    <AppBar position="sticky" elevation={0} className={styles.header}>
      <div className="wrap relative flex h-(--bar) items-center gap-1 lg:gap-3 xl:gap-5">
        <IconButton
          color="inherit"
          onClick={() => setIsMenuOpen(true)}
          aria-label="Open menu"
          className="-ml-2.5 lg:hidden"
        >
          <Menu />
        </IconButton>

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
          <InputBase
            inputRef={searchField}
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search trays, Ganesha, frames"
            startAdornment={
              <InputAdornment position="start">
                <Search />
              </InputAdornment>
            }
            slotProps={{ input: { 'aria-label': 'Search the shop' } }}
            sx={{ width: '100%', height: 44, px: 1.75, borderRadius: 999, bgcolor: 'primary.contrastText', color: 'text.primary' }}
          />
          <IconButton
            color="inherit"
            onClick={() => setIsSearchOpen(false)}
            aria-label="Close search"
            className="md:hidden"
          >
            <Close />
          </IconButton>
        </form>

        <div className="ml-auto flex shrink-0 items-center md:ml-0">
          <IconButton color="inherit" onClick={openSearch} aria-label="Search" className="md:hidden">
            <Search />
          </IconButton>
          <Tooltip title={ordersLink.label}>
            <IconButton color="inherit" component={Link} href={ordersLink.href} className="max-lg:hidden">
              <LocalShippingOutlined />
            </IconButton>
          </Tooltip>
          <Tooltip title="Wishlist">
            <IconButton color="inherit" component={Link} href="/wishlist">
              <Count of={wishlistItems.length}>
                <FavoriteBorder />
              </Count>
            </IconButton>
          </Tooltip>
          <Tooltip title="Shopping bag">
            <IconButton color="inherit" onClick={() => toggleCart(true)} className="max-lg:-mr-2.5">
              <Count of={itemsInBag}>
                <ShoppingBagOutlined />
              </Count>
            </IconButton>
          </Tooltip>
          {session ? (
            <Tooltip title={`Log out ${session.user?.name ?? ''}`}>
              <IconButton
                color="inherit"
                onClick={() => signOut({ callbackUrl: '/' })}
                aria-label="Log out"
                className="max-lg:hidden"
              >
                <Logout />
              </IconButton>
            </Tooltip>
          ) : (
            <>
              <Button variant="contained" color="secondary" component={Link} href="/login" className="ml-3 max-xl:hidden">
                Log in
              </Button>
              {/* On a tablet on its side there is only space for an icon. */}
              <Tooltip title="Log in">
                <IconButton color="inherit" component={Link} href="/login" className="max-lg:hidden xl:hidden">
                  <PersonOutlined />
                </IconButton>
              </Tooltip>
            </>
          )}
        </div>
      </div>

      <PhoneMenu isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} links={[...links, ordersLink]} />
    </AppBar>
  );
}

/** How many things are in the bag or on the wishlist. */
function Count({ of: number, children }: { of: number; children: React.ReactNode }) {
  return (
    // The key makes it pop again when the number changes.
    <Badge key={number} badgeContent={number} color="secondary" slotProps={{ badge: { className: 'pop' } }}>
      {children}
    </Badge>
  );
}
