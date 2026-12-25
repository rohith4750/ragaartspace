import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { sumLines } from '@/lib/money';
import { isOffered } from '@/lib/shop';
import { Artwork, CartItem } from '@/types';

// The same artwork can be in the bag once for each choice, such as "Rolled Canvas".
interface CartState {
  cartItems: CartItem[];
  isOpen: boolean;
  addToCart: (artwork: Artwork, quantity?: number, finish?: string | null) => void;
  removeFromCart: (artworkId: string, finish: string | null) => void;
  updateQuantity: (artworkId: string, finish: string | null, quantity: number) => void;
  /** Applies the latest prices and stock, and drops anything that can't be bought any more. */
  refreshArtworks: (artworks: Artwork[]) => void;
  clearCart: () => void;
  toggleCart: (isOpen?: boolean) => void;
}

const isLine = (item: CartItem, artworkId: string, finish: string | null) =>
  item.artwork.id === artworkId && item.finish === finish;

// Wishlists saved in a browser before artworks had choices do not have the field.
const firstChoice = (artwork: Artwork) => artwork.choices?.[0] ?? null;

/** How many more of an artwork can be added. All its choices share the same stock. */
export function quantityLeft(cartItems: CartItem[], artwork: Artwork) {
  const inBag = cartItems
    .filter((item) => item.artwork.id === artwork.id)
    .reduce((sum, item) => sum + item.quantity, 0);
  return Math.max(artwork.stock - inBag, 0);
}

export function bagTotal(cartItems: CartItem[]) {
  return sumLines(
    cartItems.map(({ artwork, quantity }) => ({ unitPrice: artwork.price, quantity }))
  );
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      cartItems: [],
      isOpen: false,
      addToCart: (artwork, quantity = 1, finish = firstChoice(artwork)) =>
        set(({ cartItems }) => {
          const added = Math.min(quantity, quantityLeft(cartItems, artwork));
          if (added === 0) return { isOpen: true };
          const isInBag = cartItems.some((item) => isLine(item, artwork.id, finish));
          return {
            cartItems: isInBag
              ? cartItems.map((item) =>
                  isLine(item, artwork.id, finish)
                    ? { ...item, quantity: item.quantity + added }
                    : item
                )
              : [...cartItems, { artwork, finish, quantity: added }],
            isOpen: true,
          };
        }),
      removeFromCart: (artworkId, finish) =>
        set(({ cartItems }) => ({
          cartItems: cartItems.filter((item) => !isLine(item, artworkId, finish)),
        })),
      updateQuantity: (artworkId, finish, quantity) =>
        set(({ cartItems }) => ({
          cartItems: cartItems.map((item) => {
            if (!isLine(item, artworkId, finish)) return item;
            const most = item.quantity + quantityLeft(cartItems, item.artwork);
            return { ...item, quantity: Math.min(Math.max(quantity, 1), most) };
          }),
        })),
      refreshArtworks: (artworks) =>
        set(({ cartItems }) => {
          const latest = new Map(artworks.map((artwork) => [artwork.id, artwork]));
          const refreshed: CartItem[] = [];
          for (const item of cartItems) {
            const artwork = latest.get(item.artwork.id);
            if (!artwork) continue;
            const finish = artwork.choices.length > 0 ? item.finish : null;
            const quantity = Math.min(item.quantity, quantityLeft(refreshed, artwork));
            // If only this choice is gone, the customer has to pick another one themselves.
            if (quantity === 0 || !isOffered(artwork, finish)) continue;
            const sameLine = refreshed.find((line) => isLine(line, artwork.id, finish));
            if (sameLine) sameLine.quantity += quantity;
            else refreshed.push({ artwork, finish, quantity });
          }
          return { cartItems: refreshed };
        }),
      clearCart: () => set({ cartItems: [] }),
      toggleCart: (isOpen) => set((state) => ({ isOpen: isOpen ?? !state.isOpen })),
    }),
    {
      name: 'raaga-cart-storage',
      partialize: (state) => ({ cartItems: state.cartItems }),
      version: 1,
      // Bags saved before version 1 did not remember the finish. Everything was canvas then.
      migrate: (saved) => {
        const { cartItems } = saved as { cartItems: CartItem[] };
        return { cartItems: cartItems.map((item) => ({ ...item, finish: 'Gallery Wrapped' })) };
      },
    }
  )
);
