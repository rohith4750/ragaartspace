import { DELIVERY_DAYS } from '@/lib/shop';

export const INDIAN_STATES = [
  'Andaman and Nicobar Islands',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Lakshadweep',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
] as const;
export type IndianState = (typeof INDIAN_STATES)[number];

/** Places couriers take noticeably longer to reach. */
const REMOTE_STATES: IndianState[] = [
  'Andaman and Nicobar Islands',
  'Arunachal Pradesh',
  'Assam',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Sikkim',
  'Tripura',
];

/**
 * India Post's PIN code ranges. The first match wins, so small areas come before
 * the bigger state whose range they sit inside. A few border towns use a
 * neighbouring state's range, which is why customers can change the state.
 */
const PIN_RANGES: [from: number, to: number, state: IndianState][] = [
  [160001, 160047, 'Chandigarh'],
  [160101, 160103, 'Chandigarh'],
  [194000, 194999, 'Ladakh'],
  [248000, 249999, 'Uttarakhand'],
  [263000, 263999, 'Uttarakhand'],
  [362520, 362540, 'Dadra and Nagar Haveli and Daman and Diu'],
  [396210, 396240, 'Dadra and Nagar Haveli and Daman and Diu'],
  [403000, 403999, 'Goa'],
  [533464, 533464, 'Puducherry'],
  [605001, 605014, 'Puducherry'],
  [609601, 609609, 'Puducherry'],
  [673310, 673310, 'Puducherry'],
  [682551, 682559, 'Lakshadweep'],
  [737000, 737999, 'Sikkim'],
  [744000, 744999, 'Andaman and Nicobar Islands'],
  [814000, 816999, 'Jharkhand'],
  [822000, 822999, 'Jharkhand'],
  [825000, 829999, 'Jharkhand'],
  [831000, 835999, 'Jharkhand'],

  [110000, 119999, 'Delhi'],
  [120000, 139999, 'Haryana'],
  [140000, 169999, 'Punjab'],
  [170000, 179999, 'Himachal Pradesh'],
  [180000, 199999, 'Jammu and Kashmir'],
  [200000, 289999, 'Uttar Pradesh'],
  [300000, 349999, 'Rajasthan'],
  [360000, 399999, 'Gujarat'],
  [400000, 449999, 'Maharashtra'],
  [450000, 489999, 'Madhya Pradesh'],
  [490000, 499999, 'Chhattisgarh'],
  [500000, 509999, 'Telangana'],
  [510000, 539999, 'Andhra Pradesh'],
  [560000, 599999, 'Karnataka'],
  [600000, 649999, 'Tamil Nadu'],
  [670000, 699999, 'Kerala'],
  [700000, 749999, 'West Bengal'],
  [750000, 779999, 'Odisha'],
  [780000, 789999, 'Assam'],
  [790000, 792999, 'Arunachal Pradesh'],
  [793000, 794999, 'Meghalaya'],
  [795000, 795999, 'Manipur'],
  [796000, 796999, 'Mizoram'],
  [797000, 798999, 'Nagaland'],
  [799000, 799999, 'Tripura'],
  [800000, 859999, 'Bihar'],
];

export type PincodeResult = { ok: true; state: IndianState } | { ok: false; error: string };

/** Checks a PIN code against India's postal areas and works out its state. */
export function lookupPincode(pincode: string): PincodeResult {
  if (!/^\d{6}$/.test(pincode)) {
    return { ok: false, error: 'Please enter a 6-digit PIN code.' };
  }
  if (pincode.startsWith('9')) {
    return { ok: false, error: 'Sorry, we do not deliver to army post office (APO/FPO) PIN codes.' };
  }
  const pin = Number(pincode);
  const match = PIN_RANGES.find(([from, to]) => pin >= from && pin <= to);
  if (!match) {
    return { ok: false, error: 'This PIN code does not exist. Please check it.' };
  }
  return { ok: true, state: match[2] };
}

/** Earliest and latest expected delivery dates for a parcel sent to this state. */
export function estimateDelivery(state: IndianState, shopState: string | undefined, from = new Date()) {
  const [earliest, latest] =
    state === shopState
      ? DELIVERY_DAYS.sameState
      : REMOTE_STATES.includes(state)
        ? DELIVERY_DAYS.remote
        : DELIVERY_DAYS.restOfIndia;

  const addDays = (days: number) => {
    const date = new Date(from);
    date.setDate(date.getDate() + days);
    return date;
  };
  return { earliest: addDays(earliest), latest: addDays(latest) };
}
