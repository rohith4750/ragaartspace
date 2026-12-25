'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Heart, ShoppingBag, X, ArrowRight } from 'lucide-react';
import { useWishlist } from '@/store/useWishlist';
import { useCart } from '@/store/useCart';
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
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-10 w-full flex-grow">
      {/* Header */}
      <div className="flex items-baseline justify-between border-b border-[#EAE3DB] pb-5 mb-8">
        <div className="flex items-baseline gap-3">
          <h1 className="font-serif text-2xl md:text-3xl text-brand-dark">My Wishlist</h1>
          <span className="text-sm text-brand-dark/60 font-medium">
            {items.length} {items.length === 1 ? 'item' : 'items'}
          </span>
        </div>
        <Link
          href="/"
          className="text-xs font-semibold uppercase tracking-wider text-brand-accent hover:underline flex items-center gap-1"
        >
          <span>Continue Shopping</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="py-20 text-center flex flex-col items-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-brand-light border border-[#EAE3DB] flex items-center justify-center">
            <Heart className="w-7 h-7 text-brand-dark/40" />
          </div>
          <h2 className="font-serif text-xl text-brand-dark">Your wishlist is empty</h2>
          <p className="text-sm text-brand-dark/60 max-w-sm">
            Save the pieces you love, so you can easily find them again and move them to your bag.
          </p>
          <Link
            href="/"
            className="mt-2 bg-brand-accent hover:bg-brand-accent-hover text-white text-xs font-bold uppercase tracking-widest px-7 py-3.5 rounded-full transition-colors shadow-xs"
          >
            Explore the Shop
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
          {items.map((artwork) => {
            const isOutOfStock = artwork.stock <= 0;
            return (
              <div
                key={artwork.id}
                className="group bg-brand-card border border-[#EAE3DB] rounded-xl overflow-hidden flex flex-col shadow-2xs hover:shadow-md transition-all duration-300"
              >
                <div className="relative aspect-[4/5] w-full bg-brand-light overflow-hidden">
                  <Link href={`/artworks/${artwork.id}`} className="block w-full h-full">
                    <img
                      src={artwork.imageUrl}
                      alt={artwork.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </Link>
                  <button
                    onClick={() => removeFromWishlist(artwork.id)}
                    aria-label="Remove from wishlist"
                    className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-white/90 hover:bg-white text-brand-dark/70 hover:text-red-600 flex items-center justify-center shadow-xs transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  {isOutOfStock && (
                    <span className="absolute bottom-2.5 left-2.5 bg-red-100 text-red-800 text-[10px] font-bold uppercase px-2 py-0.5 rounded">
                      Out of Stock
                    </span>
                  )}
                </div>

                <div className="p-3.5 flex flex-col flex-grow">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-brand-dark/50">
                    {artwork.category}
                  </span>
                  <Link
                    href={`/artworks/${artwork.id}`}
                    className="font-serif text-sm font-medium text-brand-dark hover:text-brand-accent truncate mt-0.5"
                  >
                    {artwork.title}
                  </Link>
                  <span className="text-xs text-brand-dark/50 mt-0.5">{artwork.dimensions}</span>
                  <div className="mt-2 font-serif text-base font-semibold text-brand-dark">
                    ₹{artwork.price.toLocaleString('en-IN')}
                  </div>
                </div>

                <button
                  onClick={() => handleMoveToBag(artwork)}
                  disabled={isOutOfStock}
                  className={`w-full py-3 border-t border-[#EAE3DB] text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors ${
                    isOutOfStock
                      ? 'bg-gray-50 text-gray-400 cursor-not-allowed'
                      : 'bg-brand-card text-brand-accent hover:bg-brand-accent hover:text-white cursor-pointer'
                  }`}
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>{isOutOfStock ? 'Sold Out' : 'Move to Bag'}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
