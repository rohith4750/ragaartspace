'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import FavoriteBorder from '@mui/icons-material/FavoriteBorder';
import HomeOutlined from '@mui/icons-material/HomeOutlined';
import PlayCircleOutlined from '@mui/icons-material/PlayCircleOutlined';
import ShoppingBagOutlined from '@mui/icons-material/ShoppingBagOutlined';
import StorefrontOutlined from '@mui/icons-material/StorefrontOutlined';
import Badge from '@mui/material/Badge';
import BottomNavigation from '@mui/material/BottomNavigation';
import BottomNavigationAction from '@mui/material/BottomNavigationAction';
import Paper from '@mui/material/Paper';
import { useCart } from '@/store/useCart';
import { useWishlist } from '@/store/useWishlist';

const LINKS = [
  { href: '/', label: 'Home', icon: HomeOutlined },
  { href: '/shop', label: 'Shop', icon: StorefrontOutlined },
  { href: '/blog', label: 'Videos', icon: PlayCircleOutlined },
  { href: '/wishlist', label: 'Wishlist', icon: FavoriteBorder },
];

const ACTION = {
  minWidth: 0,
  px: 0.5,
  color: 'text.primary',
  '& .MuiBottomNavigationAction-label': { fontSize: '0.75rem', fontWeight: 600 },
};

export default function MobileBottomNav() {
  const pathname = usePathname() ?? '';
  const { cartItems, toggleCart } = useCart();
  const { items: wishlistItems } = useWishlist();

  // Product pages have their price and "Add to bag" here instead. The checkout needs the space.
  if (['/dashboard', '/admin', '/artworks', '/checkout'].some((path) => pathname.startsWith(path))) return null;

  const itemsInBag = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const current = LINKS.find(({ href }) => (href === '/' ? pathname === '/' : pathname.startsWith(href)))?.href;

  return (
    <Paper
      component="nav"
      aria-label="Mobile navigation"
      elevation={8}
      square
      className="fixed inset-x-0 bottom-0 z-40 pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <BottomNavigation showLabels value={current ?? false} sx={{ height: '3.75rem' }}>
        {LINKS.map(({ href, label, icon: Icon }) => (
          <BottomNavigationAction
            key={href}
            component={Link}
            href={href}
            value={href}
            label={label}
            aria-current={current === href ? 'page' : undefined}
            icon={
              <Badge badgeContent={href === '/wishlist' ? wishlistItems.length : 0} color="primary">
                <Icon />
              </Badge>
            }
            sx={ACTION}
          />
        ))}
        <BottomNavigationAction
          onClick={() => toggleCart(true)}
          aria-label="Open shopping bag"
          label="Bag"
          icon={
            <Badge badgeContent={itemsInBag} color="primary">
              <ShoppingBagOutlined />
            </Badge>
          }
          sx={ACTION}
        />
      </BottomNavigation>
    </Paper>
  );
}
