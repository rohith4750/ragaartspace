import type { Metadata } from 'next';
import Button from '@mui/material/Button';
import Empty from '@/components/ui/Empty';
import NextLink from '@/components/ui/NextLink';

export const metadata: Metadata = { title: 'Page not found | Raaga Artspace' };

export default function NotFound() {
  return (
    <div className="flex flex-1 items-center py-4">
      <Empty title="This page is not here" text="The link may be old, or the piece may be gone." muggu={7}>
        <div className="flex flex-wrap justify-center gap-3">
          <Button component={NextLink} href="/shop" variant="contained">
            Go to the shop
          </Button>
          <Button component={NextLink} href="/" variant="outlined" color="inherit">
            Home
          </Button>
        </div>
      </Empty>
    </div>
  );
}
