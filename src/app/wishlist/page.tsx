'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import CloseIcon from '@mui/icons-material/Close';
import ShoppingBagIcon from '@mui/icons-material/ShoppingBagOutlined';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import { useNotify } from '@/components/providers/NotifyProvider';
import Empty from '@/components/ui/Empty';
import NextLink from '@/components/ui/NextLink';
import PageHeader from '@/components/ui/PageHeader';
import Photo from '@/components/ui/Photo';
import { formatRupees } from '@/lib/money';
import { useCart } from '@/store/useCart';
import { useWishlist } from '@/store/useWishlist';
import { Artwork } from '@/types';

export default function WishlistPage() {
  const { items, removeFromWishlist } = useWishlist();
  const { addToCart } = useCart();
  const router = useRouter();
  const notify = useNotify();

  const handleMoveToBag = (artwork: Artwork) => {
    if (artwork.stock <= 0) return;
    // The customer has to pick first. Older saved wishlists do not have the choices.
    if (artwork.choices?.length !== 0 && artwork.choices?.length !== 1) {
      router.push(`/artworks/${artwork.id}`);
      return;
    }
    addToCart(artwork, 1);
    removeFromWishlist(artwork.id);
  };

  return (
    <>
      <PageHeader
        title="Your wishlist"
        text={items.length > 0 ? `${items.length} saved ${items.length === 1 ? 'piece' : 'pieces'}` : undefined}
        color="bg-saree"
        muggu={14}
      />
      <div className="wrap flex-1 py-5 lg:py-8">
        {items.length === 0 ? (
          <Empty title="Nothing saved yet" text="Tap the heart on a piece you love. It will wait for you here." muggu={3}>
            <Button component={NextLink} href="/shop" variant="contained">
              Go to the shop
            </Button>
          </Empty>
        ) : (
          <ul className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-3 md:gap-x-5 lg:grid-cols-4 lg:gap-x-6">
            {items.map((artwork, i) => (
              <li
                key={artwork.id}
                className="come-in group relative flex min-w-0 flex-col"
                style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}
              >
                <Link href={`/artworks/${artwork.id}`} className="block">
                  <span className="block aspect-[4/5] overflow-hidden rounded-[1.75rem] bg-rice">
                    <Photo
                      src={artwork.imageUrl}
                      alt=""
                      sizes="(min-width: 64rem) 20rem, (min-width: 44rem) 33vw, 50vw"
                      className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${artwork.stock <= 0 ? 'opacity-60' : ''}`}
                    />
                  </span>
                  <Typography component="span" sx={{ display: 'block', mt: 1, fontWeight: 600, lineHeight: 1.375 }}>
                    {artwork.title}
                  </Typography>
                  <Typography component="span" sx={{ display: 'block', fontSize: '1.125rem', fontWeight: 700 }}>
                    {formatRupees(artwork.price)}
                  </Typography>
                </Link>
                <IconButton
                  onClick={() => {
                    removeFromWishlist(artwork.id);
                    notify(`${artwork.title} is off your wishlist`, 'info');
                  }}
                  aria-label={`Remove ${artwork.title}`}
                  className="absolute right-2 top-2"
                  sx={{ bgcolor: 'background.paper', boxShadow: 1, '&:hover': { bgcolor: 'secondary.main' } }}
                >
                  <CloseIcon fontSize="small" />
                </IconButton>
                <Button
                  variant="contained"
                  color="secondary"
                  fullWidth
                  onClick={() => handleMoveToBag(artwork)}
                  disabled={artwork.stock <= 0}
                  startIcon={artwork.stock > 0 && <ShoppingBagIcon />}
                  sx={{ mt: 1, px: 1 }}
                >
                  {artwork.stock > 0 ? 'Move to bag' : 'Sold out'}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
