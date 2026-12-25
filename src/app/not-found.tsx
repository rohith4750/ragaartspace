import type { Metadata } from 'next';
import Link from 'next/link';
import Empty from '@/components/ui/Empty';

export const metadata: Metadata = { title: 'Page not found | Raaga Artspace' };

export default function NotFound() {
  return (
    <div className="flex flex-1 items-center py-4">
      <Empty title="This page is not here" text="The link may be old, or the piece may be gone." muggu={7}>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/shop" className="btn btn-red">
            Go to the shop
          </Link>
          <Link href="/" className="btn btn-line">
            Home
          </Link>
        </div>
      </Empty>
    </div>
  );
}
