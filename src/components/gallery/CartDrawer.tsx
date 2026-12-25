'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Trash2, X } from 'lucide-react';
import Empty from '@/components/ui/Empty';
import Photo from '@/components/ui/Photo';
import QuantityPicker from '@/components/ui/QuantityPicker';
import Sheet from '@/components/ui/Sheet';
import { formatRupees } from '@/lib/money';
import { bagTotal, quantityLeft, useCart } from '@/store/useCart';

export default function CartDrawer() {
  const router = useRouter();
  const { cartItems, isOpen, toggleCart, updateQuantity, removeFromCart } = useCart();
  const close = () => toggleCart(false);

  const handleCheckoutClick = () => {
    close();
    router.push('/checkout');
  };

  return (
    <Sheet isOpen={isOpen} onClose={close} label="Shopping bag" side="right" className="bg-paper text-ink">
      <div className="flex h-(--bar) shrink-0 items-center justify-between bg-floor pl-4 pr-2 text-rice [--focus:var(--turmeric)]">
        <h2 className="title-small">Your bag</h2>
        <button
          type="button"
          onClick={close}
          aria-label="Close bag"
          className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full"
        >
          <X className="h-6 w-6" />
        </button>
      </div>

      {cartItems.length === 0 ? (
        <div className="flex flex-1 items-center overflow-y-auto">
          <Empty title="Your bag is empty" text="Find a piece you love, and add it here." muggu={4}>
            <Link href="/shop" onClick={close} className="btn btn-red">
              Go to the shop
            </Link>
          </Empty>
        </div>
      ) : (
        <>
          <ul className="flex-1 divide-y divide-edge overflow-y-auto overscroll-contain px-4">
            {cartItems.map((item) => (
              <li key={`${item.artwork.id}-${item.finish}`} className="flex gap-3.5 py-4">
                <Link href={`/artworks/${item.artwork.id}`} onClick={close} className="shrink-0">
                  <Photo
                    src={item.artwork.imageUrl}
                    alt={item.artwork.title}
                    sizes="6rem"
                    className="h-24 w-20 rounded-2xl bg-rice object-cover"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between gap-3">
                    <h3 className="font-semibold leading-snug">{item.artwork.title}</h3>
                    <span className="shrink-0 font-bold">
                      {formatRupees(item.artwork.price * item.quantity)}
                    </span>
                  </div>
                  <p className="text-[0.9375rem] leading-snug text-ink/75">
                    {[item.finish, item.artwork.dimensions].filter(Boolean).join(', ')}
                  </p>
                  <div className="mt-1.5 flex items-center justify-between">
                    <QuantityPicker
                      quantity={item.quantity}
                      canAdd={quantityLeft(cartItems, item.artwork) > 0}
                      onChange={(quantity) => updateQuantity(item.artwork.id, item.finish, quantity)}
                    />
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.artwork.id, item.finish)}
                      aria-label="Remove item"
                      className="-mr-2 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-ink/70 hover:text-kumkum"
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <div className="shrink-0 border-t border-edge bg-white p-4">
            <div className="flex items-baseline justify-between text-lg font-bold">
              <span>Total</span>
              <span className="text-2xl">{formatRupees(bagTotal(cartItems))}</span>
            </div>
            <p className="mb-3 text-[0.9375rem] text-ink/75">Includes all taxes. Delivery in India is free.</p>
            <button type="button" onClick={handleCheckoutClick} className="btn btn-red w-full">
              Go to checkout
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        </>
      )}
    </Sheet>
  );
}
