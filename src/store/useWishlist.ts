import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Artwork } from '@/types';

interface WishlistState {
  items: Artwork[];
  toggleWishlist: (artwork: Artwork) => void;
  removeFromWishlist: (artworkId: string) => void;
  isWishlisted: (artworkId: string) => boolean;
  clearWishlist: () => void;
}

export const useWishlist = create<WishlistState>()(
  persist(
    (set, get) => ({
      items: [],
      toggleWishlist: (artwork) =>
        set((state) => {
          const exists = state.items.some((item) => item.id === artwork.id);
          if (exists) {
            return {
              items: state.items.filter((item) => item.id !== artwork.id),
            };
          }
          return {
            items: [artwork, ...state.items],
          };
        }),
      removeFromWishlist: (artworkId) =>
        set((state) => ({
          items: state.items.filter((item) => item.id !== artworkId),
        })),
      isWishlisted: (artworkId) =>
        get().items.some((item) => item.id === artworkId),
      clearWishlist: () => set({ items: [] }),
    }),
    {
      name: 'raaga-wishlist-storage',
    }
  )
);
