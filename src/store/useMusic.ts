import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface MusicStore {
  isPlaying: boolean;
  sound: string;
  volume: number;
  setIsPlaying: (isPlaying: boolean) => void;
  setSound: (sound: string) => void;
  setVolume: (volume: number) => void;
}

/** The music, which the button in the corner and the menu on phones both control. */
export const useMusic = create<MusicStore>()(
  persist(
    (set) => ({
      isPlaying: false,
      sound: 'flute',
      volume: 0.3,
      setIsPlaying: (isPlaying) => set({ isPlaying }),
      setSound: (sound) => set({ sound }),
      setVolume: (volume) => set({ volume }),
    }),
    // Music never starts by itself on the next visit.
    { name: 'raaga-music', partialize: ({ sound, volume }) => ({ sound, volume }) }
  )
);
