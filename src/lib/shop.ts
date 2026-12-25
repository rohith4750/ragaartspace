// Shop rules you may want to change, all in one place.

/** How long an unpaid order keeps its paintings on hold. */
export const PAYMENT_WINDOW_MINUTES = 30;

/** How long after delivery a customer can ask for a return. */
export const RETURN_WINDOW_DAYS = 7;

/** Estimated days until delivery, as [earliest, latest]. */
export const DELIVERY_DAYS = {
  sameState: [3, 5],
  restOfIndia: [5, 8],
  remote: [8, 12],
} as const;

export const FINISHES = ['Gallery Wrapped', 'Rolled Canvas'] as const;
export type Finish = (typeof FINISHES)[number];
export const DEFAULT_FINISH: Finish = 'Gallery Wrapped';

export const RETURN_REASONS = [
  'Arrived damaged',
  'Wrong item received',
  'Different from the photos',
  'Changed my mind',
] as const;
