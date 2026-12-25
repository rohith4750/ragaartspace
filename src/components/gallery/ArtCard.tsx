'use client';

import React from 'react';
import Link from 'next/link';
import { ShoppingBag, Heart, Star } from 'lucide-react';
import { Artwork } from '@/types';
import { useCart } from '@/store/useCart';
import { useWishlist } from '@/store/useWishlist';

interface ArtCardProps {
  artwork: Artwork;
}

export default function ArtCard({ artwork }: ArtCardProps) {
  const { cartItems, addToCart, toggleCart } = useCart();
  const { items: wishlistItems, toggleWishlist } = useWishlist();

  const isOutOfStock = artwork.stock <= 0;
  const isInBag = cartItems.some((item) => item.artwork.id === artwork.id);
  const wishlisted = wishlistItems.some((item) => item.id === artwork.id);
  const hasChoices = artwork.choices.length > 1;

  const handleBagAction = (e: React.MouseEvent) => {
    // The customer has to pick first, so let the card open the product page.
    if (hasChoices && !isInBag) return;
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;
    if (isInBag) {
      toggleCart(true);
    } else {
      addToCart(artwork, 1);
    }
  };

  const handleWishlistToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(artwork);
  };

  return (
    <Link
      href={`/artworks/${artwork.id}`}
      className="group flex flex-col bg-brand-card rounded-xl overflow-hidden border border-[#EAE3DB] hover:shadow-lg transition-all duration-300"
    >
      {/* Image container (Myntra-style 4:5 portrait card) */}
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-brand-light">
        <img
          src={artwork.imageUrl}
          alt={artwork.title}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          loading="lazy"
        />

        {/* Top-left Stock Badge */}
        {isOutOfStock ? (
          <span className="absolute top-2.5 left-2.5 bg-red-600 text-white text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded">
            Sold Out
          </span>
        ) : artwork.stock <= 5 ? (
          <span className="absolute top-2.5 left-2.5 bg-amber-500/95 text-white text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded">
            Only {artwork.stock} Left
          </span>
        ) : null}

        {/* Top-right Wishlist Heart */}
        <button
          onClick={handleWishlistToggle}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/90 hover:bg-white shadow-xs flex items-center justify-center transition-transform duration-200 hover:scale-110 cursor-pointer z-10"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              wishlisted
                ? 'fill-rose-500 text-rose-500'
                : 'text-brand-dark/70 hover:text-rose-500'
            }`}
          />
        </button>

        {/* Bottom-left Rating / Authenticity Pill (Myntra style) */}
        <div className="absolute bottom-2.5 left-2.5 bg-white/90 backdrop-blur-xs px-2 py-0.5 rounded text-[11px] font-bold text-brand-dark flex items-center gap-1 shadow-2xs group-hover:opacity-0 transition-opacity duration-200">
          <span>4.9</span>
          <Star className="w-3 h-3 fill-brand-accent text-brand-accent" />
          <span className="text-brand-dark/40 font-normal">|</span>
          <span className="text-[10px] font-semibold text-brand-dark/70 uppercase">
            {artwork.category}
          </span>
        </div>

        {/* Myntra-style Hover Slide-Up Action Bar */}
        <div className="hidden md:flex absolute inset-x-0 bottom-0 bg-white/95 backdrop-blur-xs p-2.5 translate-y-full group-hover:translate-y-0 transition-transform duration-200 border-t border-[#EAE3DB]">
          <button
            onClick={handleBagAction}
            disabled={isOutOfStock}
            className={`w-full py-2 rounded-md text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors ${
              isOutOfStock
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : isInBag
                ? 'bg-brand-dark text-white hover:bg-brand-dark/90 cursor-pointer'
                : 'bg-brand-accent text-white hover:bg-brand-accent-hover cursor-pointer'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>
              {isOutOfStock ? 'Sold Out' : isInBag ? 'Go to Bag' : hasChoices ? 'Choose an Option' : 'Add to Bag'}
            </span>
          </button>
        </div>
      </div>

      {/* Card Details (Myntra clean metadata stack) */}
      <div className="p-3.5 flex flex-col flex-grow">
        <span className="mb-0.5 text-[11px] font-bold uppercase tracking-wider text-brand-dark/85">
          Raaga Artspace
        </span>

        <h3 className="font-serif text-sm md:text-base text-brand-dark/90 group-hover:text-brand-accent transition-colors truncate">
          {artwork.title}
        </h3>

        <p className="text-xs text-brand-dark/55 mt-0.5 truncate">
          {[artwork.material, artwork.dimensions].filter(Boolean).join(' • ')}
        </p>

        <div className="mt-2.5 pt-2 border-t border-[#F8F4EF] flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-1.5">
            <span className="font-serif text-base font-bold text-brand-dark">
              ₹{artwork.price.toLocaleString('en-IN')}
            </span>
            <span className="text-[10px] font-semibold text-brand-accent uppercase">
              Free Ship
            </span>
          </div>

          {/* Mobile quick Add to Bag button */}
          <button
            onClick={handleBagAction}
            disabled={isOutOfStock}
            className={`md:hidden px-2.5 py-1.5 rounded-md text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${
              isOutOfStock
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : isInBag
                ? 'bg-brand-dark text-white'
                : 'bg-brand-accent text-white'
            }`}
          >
            <ShoppingBag className="w-3 h-3" />
            <span>{isOutOfStock ? 'Out' : isInBag ? 'Bag' : hasChoices ? 'Choose' : 'Add'}</span>
          </button>
        </div>
      </div>
    </Link>
  );
}
