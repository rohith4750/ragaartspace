'use client';

import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import React from 'react';
import Image from 'next/image';
import NextLink from 'next/link';
import { useSession } from 'next-auth/react';
import { usePathname } from 'next/navigation';
import Gadapa from '@/components/ui/Gadapa';
import { INSTAGRAM_URL, YOUTUBE_URL } from '@/lib/contact';
import { CATEGORIES, categoryUrl } from '@/lib/shop';
import logo from './logo.svg';

export default function Footer({ whatsappUrl }: { whatsappUrl: string | null }) {
  const { data: session } = useSession();
  const pathname = usePathname();

  if (pathname?.startsWith('/dashboard') || pathname?.startsWith('/admin')) return null;

  return (
    <footer className="mt-auto text-rice [--focus:var(--turmeric)]">
      <Gadapa />
      <div className="bg-floor pb-[calc(4.25rem+env(safe-area-inset-bottom))] md:pb-0">
        <div className="wrap grid grid-cols-2 gap-x-6 gap-y-4 py-5 md:grid-cols-[1.7fr_1fr_1fr_1fr] md:py-7 lg:py-9">
          <div className="flex items-center gap-4 max-md:col-span-2 md:flex-col md:items-start lg:flex-row lg:items-center lg:gap-6">
            <Image src={logo} alt="Raaga Artspace" className="h-20 w-auto shrink-0 md:h-24 lg:h-36" />
            <Typography variant="body2" sx={{ maxWidth: '17rem', fontSize: '0.9375rem', lineHeight: 1.625 }}>
              Hand-painted trays, Little Ganeshas, frames and paintings, made with old school Telugu charm.
            </Typography>
          </div>
          {/* A phone has these in its menu. */}
          <Links
            title="Shop"
            className="max-md:hidden"
            links={[
              ...CATEGORIES.map((name) => ({ label: name, href: categoryUrl(name) })),
              { label: 'Custom orders', href: '/custom-orders' },
            ]}
          />
          <Links
            title="Help"
            links={[
              { label: 'Track an order', href: '/orders/track' },
              ...(session ? [{ label: 'My orders', href: '/orders' }] : []),
              { label: 'Our story', href: '/about' },
            ]}
          />
          <Links
            title="Follow us"
            links={[
              { label: 'Instagram', href: INSTAGRAM_URL },
              { label: 'YouTube', href: YOUTUBE_URL },
              ...(whatsappUrl ? [{ label: 'WhatsApp', href: whatsappUrl }] : []),
            ]}
          />
        </div>
        <Typography variant="body2" className="wrap border-t border-rice/20 py-3 md:py-4">
          © {new Date().getFullYear()} Raaga Artspace
        </Typography>
      </div>
    </footer>
  );
}

interface LinksProps {
  title: string;
  links: { label: string; href: string }[];
  className?: string;
}

function Links({ title, links, className }: LinksProps) {
  return (
    <div className={className}>
      <Typography variant="h6" component="h2" color="secondary">
        {title}
      </Typography>
      <ul className="md:mt-1">
        {links.map(({ label, href }) => (
          <li key={href}>
            <Link
              component={NextLink}
              color="inherit"
              underline="hover"
              href={href}
              {...(href.startsWith('http') && { target: '_blank', rel: 'noopener noreferrer' })}
              className="inline-block py-2.5 underline-offset-4 pointer-fine:py-1.5"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
