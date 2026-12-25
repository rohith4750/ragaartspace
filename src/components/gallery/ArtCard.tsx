'use client';

import React, { useState, ViewTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Check, Heart, Plus } from 'lucide-react';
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
      ? ['Choose', ArrowRight]
      : ['Add', Plus];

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
          <span
            className={`absolute left-2.5 top-2.5 rounded-full px-2.5 py-0.5 text-[0.8125rem] font-semibold ${isSoldOut ? 'bg-ink text-rice' : 'bg-turmeric text-ink'}`}
          >
            {isSoldOut ? 'Sold out' : `Only ${artwork.stock} left`}
          </span>
        )}
      </div>

      <h3 className="mt-2.5 text-[1.0625rem] font-bold leading-snug">
        {/* The link covers the whole card. The buttons are on top of it. */}
        <Link
          href={url}
          prefetch={isWanted ? true : null}
          className="after:absolute after:inset-0 after:rounded-3xl group-hover:underline group-hover:underline-offset-4"
        >
          {artwork.title}
        </Link>
      </h3>
      <p className="text-sm leading-snug text-ink/75">
        {[artwork.category, artwork.dimensions].filter(Boolean).join(', ')}
      </p>
      <div className="mt-auto flex items-center justify-between gap-2 pt-1.5">
        <span className="text-lg font-bold @min-[13rem]:text-xl">{formatRupees(artwork.price)}</span>
        {!isSoldOut && (
          <button
            type="button"
            onClick={handleBag}
            aria-label={`${bagLabel}: ${artwork.title}`}
            className={`relative z-10 inline-flex h-11 min-w-11 cursor-pointer items-center justify-center gap-1 rounded-full font-bold transition-colors @min-[9.75rem]:px-3 ${isInBag ? 'bg-leaf text-rice' : 'bg-turmeric text-ink hover:bg-kumkum hover:text-rice'}`}
          >
            {/* On small phones there is only space for the icon or the word. */}
            <BagIcon
              className={`h-5 w-5 shrink-0 ${isInBag ? '' : hasChoices ? '@min-[9.75rem]:hidden' : '@min-[9.75rem]:@max-[10.75rem]:hidden'}`}
            />
            <span className={`hidden ${isInBag ? '@min-[12rem]:inline' : '@min-[9.75rem]:inline'}`}>{bagLabel}</span>
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={() => toggleWishlist(artwork)}
        aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
        aria-pressed={isWishlisted}
        className="absolute right-1.5 top-1.5 z-10 flex h-11 w-11 cursor-pointer items-center justify-center"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/95 transition-transform hover:scale-110 active:scale-90">
          <Heart
            className={`h-5 w-5 transition-colors ${isWishlisted ? 'fill-kumkum text-kumkum' : 'text-ink'}`}
          />
        </span>
      </button>
    </article>
  );
}
