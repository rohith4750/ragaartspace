'use client';

// Server components cannot hand the Link of Next.js to Material UI, but they can hand over this one:
// <Button component={NextLink} href="/shop">
import NextLink from 'next/link';

export default NextLink;
