'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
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
            <p className="max-w-[17rem] text-[0.9375rem] leading-relaxed">
              Hand-painted trays, Little Ganeshas, frames and paintings, made with old school Telugu charm.
            </p>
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
        <p className="wrap border-t border-rice/20 py-3 text-sm md:py-4">
          © {new Date().getFullYear()} Raaga Artspace
        </p>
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
      <h2 className="title-small text-turmeric">{title}</h2>
      <ul className="md:mt-1">
        {links.map(({ label, href }) => (
          <li key={href}>
            <Link
              href={href}
              {...(href.startsWith('http') && { target: '_blank', rel: 'noopener noreferrer' })}
              className="inline-block py-2.5 underline-offset-4 hover:underline pointer-fine:py-1.5"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
