'use client';

import React from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { usePathname } from 'next/navigation';
import { INSTAGRAM_URL } from '@/lib/contact';

export default function Footer({ whatsappUrl }: { whatsappUrl: string | null }) {
  const { data: session } = useSession();
  const pathname = usePathname();

  const isControlCenter = pathname?.startsWith('/dashboard') || pathname?.startsWith('/admin');

  if (isControlCenter) {
    return null;
  }

  return (
    <footer className="w-full bg-brand-light border-t border-[#EAE3DB] py-12 pb-24 md:pb-12 px-6 mt-auto">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="text-center md:text-left">
          <div className="flex items-center space-x-2.5 mb-4">
            <img
              src="/images/logo.jpg"
              alt="RAAGA Artspace"
              className="w-8 h-8 rounded-full object-cover border border-[#EAE3DB]"
            />
            <h3 className="font-serif text-xl tracking-wider text-brand-dark">RAAGA Artspace</h3>
          </div>
          <p className="text-sm text-brand-dark/70 max-w-xs leading-relaxed">
            A digital sanctuary showcasing mindful, spiritual, and calming artwork. Designed to bring peaceful energy and soulful aesthetics into your home.
          </p>
        </div>
        <div>
          <h4 className="font-semibold text-xs tracking-widest text-brand-dark/80 uppercase mb-4">Explore</h4>
          <ul className="space-y-2 text-sm text-brand-dark/70">
            <li>
              <Link href="/" className="hover:text-brand-accent transition-colors">Art Gallery</Link>
            </li>
            <li>
              <Link href="/custom-orders" className="hover:text-brand-accent transition-colors">Custom Orders</Link>
            </li>
            <li>
              <Link href="/blog" className="hover:text-brand-accent transition-colors">Video Meditations (Blog)</Link>
            </li>
            <li>
              <Link href="/about" className="hover:text-brand-accent transition-colors">About Raaga Artspace</Link>
            </li>
            <li>
              <Link href="/wishlist" className="hover:text-brand-accent transition-colors">My Wishlist</Link>
            </li>
            {session && (
              <li>
                <Link href="/orders" className="hover:text-brand-accent transition-colors">My Orders</Link>
              </li>
            )}
            <li>
              <Link href="/orders/track" className="hover:text-brand-accent transition-colors">Track an Order</Link>
            </li>
            <li>
              <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="hover:text-brand-accent transition-colors">Instagram</a>
            </li>
            {whatsappUrl && (
              <li>
                <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="hover:text-brand-accent transition-colors">WhatsApp</a>
              </li>
            )}
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-xs tracking-widest text-brand-dark/80 uppercase mb-4">Mindful Statement</h4>
          <p className="text-xs text-brand-dark/65 italic leading-relaxed">
            "Art is not what you see, but what you make others feel. Let every canvas be a visual meditation for your home."
          </p>
          <div className="mt-4 text-xs text-brand-dark/50">
            © {new Date().getFullYear()} Raaga Artspace. All rights reserved.
          </div>
        </div>
      </div>
    </footer>
  );
}
