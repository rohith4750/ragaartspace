'use client';

import React, { useState, ViewTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Add from '@mui/icons-material/Add';
import ArrowForward from '@mui/icons-material/ArrowForward';
import Check from '@mui/icons-material/Check';
import Favorite from '@mui/icons-material/Favorite';
import FavoriteBorder from '@mui/icons-material/FavoriteBorder';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import Photo from '@/components/ui/Photo';
import { formatRupees } from '@/lib/money';
import { Artwork } from '@/types';
import { useCart } from '@/store/useCart';
import { useWishlist } from '@/store/useWishlist';

interface Props {
  artwork: Artwork;
  /** Whether its photo flies to the page of the product when someone opens it. */
  canFly?: boolean;
}

export default function ArtCard({ artwork, canFly = true }: Props) {
  const router = useRouter();
  const { cartItems, addToCart, toggleCart } = useCart();
  const { items: wishlistItems, toggleWishlist } = useWishlist();
  // The page of a product loads as soon as someone points at it, so it opens at once.
  const [isWanted, setIsWanted] = useState(false);

  const isSoldOut = artwork.stock <= 0;
  const hasChoices = artwork.choices.length > 1;
  const isInBag = cartItems.some((item) => item.artwork.id === artwork.id);
  const isWishlisted = wishlistItems.some((item) => item.id === artwork.id);
  const url = `/artworks/${artwork.id}`;

  const handleBag = () => {
    if (isInBag) toggleCart(true);
    // The customer has to pick an option first.
    else if (hasChoices) router.push(url);
    else addToCart(artwork, 1);
  };
  const [bagLabel, BagIcon] = isInBag
    ? ['In bag', Check]
    : hasChoices
      ? ['Choose', ArrowForward]
      : ['Add', Add];

  return (
    <article className="group @container relative flex h-full flex-col" onPointerEnter={() => setIsWanted(true)}>
      <div className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-rice">
        <ViewTransition name={canFly ? `photo-${artwork.id}` : 'auto'} share="photo" default="none">
          <Photo
            src={artwork.imageUrl}
            alt=""
            sizes="(min-width: 64rem) 20rem, (min-width: 44rem) 33vw, 50vw"
            className={`h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 ${isSoldOut ? 'opacity-60' : ''}`}
          />
        </ViewTransition>
        {(isSoldOut || artwork.stock <= 5) && (
          <Chip
            size="small"
            color="secondary"
            label={isSoldOut ? 'Sold out' : `Only ${artwork.stock} left`}
            className={`absolute left-2.5 top-2.5 ${isSoldOut ? 'bg-ink text-rice' : ''}`}
          />
        )}
      </div>

      <Typography component="h3" sx={{ mt: 1.25, fontSize: '1.0625rem', fontWeight: 700, lineHeight: 1.375 }}>
        {/* The link covers the whole card. The buttons are on top of it. */}
        <Link
          href={url}
          prefetch={isWanted ? true : null}
          className="after:absolute after:inset-0 after:rounded-3xl group-hover:underline group-hover:underline-offset-4"
        >
          {artwork.title}
        </Link>
      </Typography>
      <Typography variant="body2" color="textSecondary">
        {[artwork.category, artwork.dimensions].filter(Boolean).join(', ')}
      </Typography>
      <div className="mt-auto flex items-center justify-between gap-2 pt-1.5">
        <span className="text-lg font-bold @min-[13rem]:text-xl">{formatRupees(artwork.price)}</span>
        {!isSoldOut && (
          <Button
            variant="contained"
            color={isInBag ? 'success' : 'secondary'}
            onClick={handleBag}
            aria-label={`${bagLabel}: ${artwork.title}`}
            className="relative z-10 min-w-11 gap-1 px-0 @min-[9.75rem]:px-3"
          >
            {/* On small phones there is only space for the icon or the word. */}
            <BagIcon
              className={`h-5 w-5 shrink-0 ${isInBag ? '' : hasChoices ? '@min-[9.75rem]:hidden' : '@min-[9.75rem]:@max-[10.75rem]:hidden'}`}
            />
            <span className={`hidden ${isInBag ? '@min-[12rem]:inline' : '@min-[9.75rem]:inline'}`}>{bagLabel}</span>
          </Button>
        )}
      </div>

      <IconButton
        onClick={() => toggleWishlist(artwork)}
        aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
        aria-pressed={isWishlisted}
        color={isWishlisted ? 'primary' : 'inherit'}
        className="absolute right-2 top-2 z-10 bg-white/95 transition-transform hover:scale-110 active:scale-90"
      >
        {isWishlisted ? <Favorite /> : <FavoriteBorder />}
      </IconButton>
    </article>
  );
}
