import type { StaticImageData } from 'next/image';
import frame from '@/components/home/photos/frame.webp';
import ganesha from '@/components/home/photos/ganesha.webp';
import painting from '@/components/home/photos/painting.webp';
import tray from '@/components/home/photos/tray-dancer.webp';
import type { Category } from '@/lib/shop';

/** Every category has its own colour and photo, the same on all pages. */
export const CATEGORY_LOOK: Record<Category, { color: string; photo: StaticImageData }> = {
  'Chitra Charm': { color: 'bg-leaf text-rice', photo: tray },
  'Little Ganesha': { color: 'bg-turmeric text-ink', photo: ganesha },
  Frames: { color: 'bg-sky text-ink', photo: frame },
  Paintings: { color: 'bg-saree text-ink', photo: painting },
};
