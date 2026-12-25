// Shop rules you may want to change, all in one place.

/** What the shop sells, in the order customers see it. */
export const CATEGORIES = ['Chitra Charm', 'Little Ganesha', 'Frames', 'Paintings'] as const;
export type Category = (typeof CATEGORIES)[number];

/** Shown at the top of each category. */
export const CATEGORY_TEXT: Record<Category, string> = {
  'Chitra Charm': 'Hand-painted trays with traditional Telugu designs, for your wall or display shelf.',
  'Little Ganesha': 'Little Ganesha idols and DIY paint kits.',
  Frames: 'Hand-painted frames for your wall.',
  Paintings: 'Paintings and mandalas for your home.',
};

/** The address of the shop with only one category. */
export const categoryUrl = (name: string) => `/shop?category=${encodeURIComponent(name)}`;

/** How many photos and choices one product can have. */
export const MAX_PRODUCT_PHOTOS = 8;
export const MAX_CHOICES = 6;

/** If an artwork can be bought with this choice. Null means there was nothing to choose. */
export const isOffered = ({ choices }: { choices: string[] }, choice: string | null) =>
  choice === null ? choices.length === 0 : choices.includes(choice);

/** What customers can ask for on the custom order page. */
export const CUSTOM_ORDER_KINDS: readonly string[] = [...CATEGORIES, 'Something else'];
export const MAX_CUSTOM_ORDER_PHOTOS = 3;

/** What happens after someone asks for a custom order. */
export const CUSTOM_ORDER_STEPS = [
  'Tell us your idea. Photos help.',
  'We reply with a price and a date.',
  'You say yes, and we start painting.',
];

/** The buttons above the videos. */
export const VIDEO_TOPICS = ['Little Ganesha', 'Orders', 'Gods', 'Drawings'] as const;

/** How long an unpaid order keeps its artworks on hold. */
export const PAYMENT_WINDOW_MINUTES = 30;

/** How long after delivery a customer can ask for a return. */
export const RETURN_WINDOW_DAYS = 7;

/** Estimated days until delivery, as [earliest, latest]. */
export const DELIVERY_DAYS = {
  sameState: [3, 5],
  restOfIndia: [5, 8],
  remote: [8, 12],
} as const;

export const RETURN_REASONS = [
  'Arrived damaged',
  'Wrong item received',
  'Different from the photos',
  'Changed my mind',
] as const;
