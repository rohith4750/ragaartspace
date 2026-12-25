'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShoppingBag, X } from 'lucide-react';
import Empty from '@/components/ui/Empty';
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
            <Link href="/shop" className="btn btn-red">
              Go to the shop
            </Link>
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
                  <span className="mt-2 block font-semibold leading-snug">{artwork.title}</span>
                  <span className="block text-lg font-bold">{formatRupees(artwork.price)}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => removeFromWishlist(artwork.id)}
                  aria-label={`Remove ${artwork.title}`}
                  className="absolute right-2 top-2 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white shadow-sm hover:bg-turmeric"
                >
                  <X className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleMoveToBag(artwork)}
                  disabled={artwork.stock <= 0}
                  className="btn btn-sun mt-2 w-full px-2"
                >
                  {artwork.stock > 0 && <ShoppingBag className="h-5 w-5" />}
                  {artwork.stock > 0 ? 'Move to bag' : 'Sold out'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
