'use client';

import React, { useState } from 'react';
import { ArrowRight, Heart, ShoppingBag } from 'lucide-react';
import QuantityPicker from '@/components/ui/QuantityPicker';
import { formatRupees } from '@/lib/money';
import { quantityLeft, useCart } from '@/store/useCart';
import { useWishlist } from '@/store/useWishlist';
import { Artwork } from '@/types';

export default function AddToCartButton({ artwork }: { artwork: Artwork }) {
  const { cartItems, addToCart, toggleCart } = useCart();
  const { items: wishlistItems, toggleWishlist } = useWishlist();
  const [chosenQuantity, setChosenQuantity] = useState(1);
  const [finish, setFinish] = useState(artwork.choices[0] ?? null);

  const isSoldOut = artwork.stock <= 0;
  const isInBag = cartItems.some(
    (item) => item.artwork.id === artwork.id && item.finish === finish
  );
  // What is already in the bag, whatever was chosen, counts towards the stock.
  const left = quantityLeft(cartItems, artwork);
  const quantity = Math.max(Math.min(chosenQuantity, left), 1);
  const isAllInBag = !isSoldOut && left === 0;
  const isWishlisted = wishlistItems.some((item) => item.id === artwork.id);

  const bagButton = isSoldOut ? (
    <button type="button" disabled className="btn btn-red flex-1">
      Sold out
    </button>
  ) : isAllInBag || isInBag ? (
    <button type="button" onClick={() => toggleCart(true)} className="btn btn-red flex-1">
      Go to your bag
      <ArrowRight className="h-5 w-5" />
    </button>
  ) : (
    <button type="button" onClick={() => addToCart(artwork, quantity, finish)} className="btn btn-red flex-1">
      <ShoppingBag className="h-5 w-5" />
      Add to bag
    </button>
  );

  return (
    <div className="mt-4 space-y-4">
      {/* Choices, such as the finish of a canvas */}
      {artwork.choices.length > 0 && (
        <fieldset>
          <legend className="label">Choose an option</legend>
          <div className="flex flex-wrap gap-2">
            {artwork.choices.map((choice) => (
              <button
                key={choice}
                type="button"
                onClick={() => setFinish(choice)}
                aria-pressed={finish === choice}
                className={`min-h-11 cursor-pointer rounded-full border-[1.5px] px-4 font-medium transition-colors ${finish === choice ? 'border-ink bg-ink text-rice' : 'border-ink/25 bg-white hover:border-ink'}`}
              >
                {choice}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {isAllInBag && !isInBag && (
        <p role="status">
          Your bag already has every piece we have left, with another option. To switch, remove it
          from your bag first.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {!isSoldOut && (
          <QuantityPicker quantity={quantity} canAdd={quantity < left} onChange={setChosenQuantity} />
        )}
        {/* On a tablet the button has its own row. */}
        <div className="flex max-lg:order-last max-lg:basis-full max-md:hidden lg:flex-1">{bagButton}</div>
        <button
          type="button"
          onClick={() => toggleWishlist(artwork)}
          aria-pressed={isWishlisted}
          className={`btn px-5 max-lg:flex-1 ${isWishlisted ? 'btn-sun' : 'btn-line'}`}
        >
          <Heart className={`h-5 w-5 ${isWishlisted ? 'fill-kumkum text-kumkum' : ''}`} />
          {isWishlisted ? 'Saved' : 'Save'}
        </button>
      </div>

      {/* On a phone the price and the button are always in reach. */}
      <div className="fixed inset-x-0 bottom-0 z-40 !m-0 flex h-[calc(4.25rem+env(safe-area-inset-bottom))] items-center gap-4 border-t border-edge bg-white px-4 pb-[env(safe-area-inset-bottom)] md:hidden">
        <span className="text-xl font-bold">{formatRupees(artwork.price)}</span>
        {bagButton}
      </div>
    </div>
  );
}
