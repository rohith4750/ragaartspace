import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import NextLink from '@/components/ui/NextLink';
import React from 'react';
import Image from 'next/image';
import { isRazorpayConfigured } from '@/lib/razorpay';
import { DELIVERY_DAYS, RETURN_WINDOW_DAYS } from '@/lib/shop';
import styles from './home.module.css';
import packedPhoto from './photos/packed.webp';

/** What customers ask before they buy. */
export default function GoodToKnow() {
  return (
    <section aria-labelledby="good-to-know" className={`bg-rice ${styles.half}`}>
      <div>
        <Typography variant="h1" component="h2" id="good-to-know">
          From our table to your door
        </Typography>
        <dl className="mt-3 divide-y divide-ink/15">
          <Fact name="Free delivery in India">
            {DELIVERY_DAYS.sameState[0]} to {DELIVERY_DAYS.remote[1]} days. Enter your PIN code on any
            product page to see yours.
          </Fact>
          {isRazorpayConfigured() && (
            <Fact name="Safe payment">Pay online with UPI, a card or net banking.</Fact>
          )}
          <Fact name="Follow your parcel">
            <Link component={NextLink} href="/orders/track" sx={{ fontWeight: 600 }}>
              Track your order
            </Link>{' '}
            with your order number and email.
          </Fact>
          <Fact name="Returns">Not happy? Ask for a return within {RETURN_WINDOW_DAYS} days of delivery.</Fact>
        </dl>
      </div>
      <Image
        src={packedPhoto}
        alt="Two parcels in gold paper, tied with string"
        sizes="(min-width: 44rem) 15rem, 7rem"
        className={styles.halfPhoto}
      />
    </section>
  );
}

function Fact({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className="py-2.5">
      <Typography component="dt" sx={{ fontSize: '1.0625rem', fontWeight: 700, lineHeight: 1.375 }}>
        {name}
      </Typography>
      <Typography component="dd" sx={{ lineHeight: 1.375 }}>
        {children}
      </Typography>
    </div>
  );
}
