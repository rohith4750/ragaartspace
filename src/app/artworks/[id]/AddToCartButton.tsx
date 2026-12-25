'use client';

import React, { useState } from 'react';
import { ShoppingBag, Plus, Minus, Heart, ArrowRight } from 'lucide-react';
import { Artwork } from '@/types';
import { DEFAULT_FINISH, FINISHES, type Finish } from '@/lib/shop';
import { quantityLeft, useCart } from '@/store/useCart';
import { useWishlist } from '@/store/useWishlist';

interface AddToCartButtonProps {
  artwork: Artwork;
}

export default function AddToCartButton({ artwork }: AddToCartButtonProps) {
  const { cartItems, addToCart, toggleCart } = useCart();
  const { items: wishlistItems, toggleWishlist } = useWishlist();
  const [chosenQuantity, setChosenQuantity] = useState(1);
  const [finish, setFinish] = useState<Finish>(DEFAULT_FINISH);

  const isOutOfStock = artwork.stock <= 0;
  const isInBag = cartItems.some(
    (item) => item.artwork.id === artwork.id && item.finish === finish
  );
  // What is already in the bag, in any finish, counts towards the stock.
  const left = quantityLeft(cartItems, artwork);
  const quantity = Math.max(Math.min(chosenQuantity, left), 1);
  const isAllInBag = !isOutOfStock && left === 0;
  const wishlisted = wishlistItems.some((item) => item.id === artwork.id);

  return (
    <div className="space-y-5">
      {/* Myntra-style Size / Canvas Dimension Selector */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-dark">
            Canvas Size
          </span>
          <span className="text-[11px] text-brand-dark/55">Ready to hang</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="px-4 py-2 rounded-full border-2 border-brand-accent bg-brand-accent/10 text-xs font-bold text-brand-dark">
            {artwork.dimensions}
          </span>
        </div>
      </div>

      {/* Finish Option */}
      <div className="space-y-2">
        <span className="text-xs font-bold uppercase tracking-widest text-brand-dark block">
          Select Finish
        </span>
        <div className="flex flex-wrap gap-2">
          {FINISHES.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setFinish(opt)}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                finish === opt
                  ? 'border-brand-dark bg-brand-dark text-white'
                  : 'border-[#EAE3DB] bg-brand-card text-brand-dark/75 hover:border-brand-dark'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      {/* Quantity */}
      {!isOutOfStock && (
        <div className="flex items-center space-x-4">
          <span className="text-xs uppercase tracking-wider text-brand-dark/60 font-semibold">
            Quantity:
          </span>
          <div className="flex items-center border border-[#EAE3DB] rounded-md bg-brand-light overflow-hidden">
            <button
              type="button"
              onClick={() => setChosenQuantity(quantity - 1)}
              className="px-3 py-1.5 hover:bg-[#EAE3DB] text-brand-dark transition-colors cursor-pointer"
              disabled={quantity <= 1}
              aria-label="Decrease quantity"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="px-4 text-sm font-bold text-brand-dark">{quantity}</span>
            <button
              type="button"
              onClick={() => setChosenQuantity(quantity + 1)}
              className="px-3 py-1.5 hover:bg-[#EAE3DB] text-brand-dark transition-colors cursor-pointer"
              disabled={quantity >= left}
              aria-label="Increase quantity"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
          <span className="text-xs text-brand-dark/50 font-medium">
            ({artwork.stock} available)
          </span>
        </div>
      )}

      {isAllInBag && !isInBag && (
        <p role="status" className="text-xs text-brand-dark/70">
          Your bag already has every piece we have left, in the other finish. To switch, remove it
          from your bag first.
        </p>
      )}

      {/* Side-by-side Myntra CTAs: ADD TO BAG + WISHLIST */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1">
        {isAllInBag || (isInBag && !isOutOfStock) ? (
          <button
            type="button"
            onClick={() => toggleCart(true)}
            className="sm:col-span-7 py-3.5 px-6 rounded-md text-xs font-bold tracking-widest uppercase bg-brand-dark hover:bg-brand-dark/90 text-white transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs"
          >
            <span>Go to Bag</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => addToCart(artwork, quantity, finish)}
            disabled={isOutOfStock}
            className={`sm:col-span-7 py-3.5 px-6 rounded-md text-xs font-bold tracking-widest uppercase transition-all flex items-center justify-center gap-2 shadow-xs ${
              isOutOfStock
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : 'bg-brand-accent hover:bg-brand-accent-hover text-white cursor-pointer'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>{isOutOfStock ? 'Sold Out' : 'Add to Bag'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => toggleWishlist(artwork)}
          className={`sm:col-span-5 py-3.5 px-4 rounded-md text-xs font-bold tracking-widest uppercase border transition-all flex items-center justify-center gap-2 cursor-pointer ${
            wishlisted
              ? 'border-rose-500 bg-rose-50 text-rose-600'
              : 'border-[#EAE3DB] bg-brand-card text-brand-dark hover:border-brand-dark'
          }`}
        >
          <Heart
            className={`w-4 h-4 ${wishlisted ? 'fill-rose-500 text-rose-500' : ''}`}
          />
          <span>{wishlisted ? 'Wishlisted' : 'Wishlist'}</span>
        </button>
      </div>
    </div>
  );
}
