'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Pause, Play, X } from 'lucide-react';
import { signOut, useSession } from 'next-auth/react';
import { CATEGORY_LOOK } from '@/components/gallery/category-look';
import Sheet from '@/components/ui/Sheet';
import { CATEGORIES, categoryUrl } from '@/lib/shop';
import { useMusic } from '@/store/useMusic';
import ShopLink from './ShopLink';
import letters from './logo-letters.svg';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  links: { href: string; label: string }[];
}

/** The menu on phones and tablets. */
export default function PhoneMenu({ isOpen, onClose, links }: Props) {
  const { data: session } = useSession();
  const { isPlaying, setIsPlaying } = useMusic();
  const MusicIcon = isPlaying ? Pause : Play;

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      label="Menu"
      side="left"
      className="overflow-y-auto overscroll-contain bg-floor px-4 pb-5 text-rice [--focus:var(--turmeric)]"
    >
      <div className="flex h-(--bar) shrink-0 items-center justify-between">
        <Image src={letters} alt="Raaga Artspace" className="h-8 w-auto" />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close menu"
          className="-mr-2 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full"
        >
          <X className="h-6 w-6" />
        </button>
      </div>

      <ul className="grid grid-cols-2 gap-2">
        {CATEGORIES.map((name) => (
          <li key={name}>
            <ShopLink
              href={categoryUrl(name)}
              onClick={onClose}
              className={`flex h-[5.5rem] items-center gap-2.5 rounded-3xl p-2 pr-3 ${CATEGORY_LOOK[name].color}`}
            >
              <span className="h-full w-12 shrink-0 overflow-hidden rounded-full">
                <Image src={CATEGORY_LOOK[name].photo} alt="" sizes="48px" className="h-full w-full object-cover" />
              </span>
              <span className="font-display text-lg font-semibold leading-tight">{name}</span>
            </ShopLink>
          </li>
        ))}
      </ul>

      <ul className="mt-3 divide-y divide-rice/20 border-b border-rice/20">
        {links.map(({ href, label }) => (
          <li key={href}>
            <Link href={href} onClick={onClose} className="block py-2.5 font-display text-[1.35rem] font-semibold leading-tight">
              {label}
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-auto flex flex-wrap gap-2.5 pt-5">
        {session ? (
          <button type="button" onClick={() => signOut({ callbackUrl: '/' })} className="btn btn-line">
            Log out
          </button>
        ) : (
          <Link href="/login" onClick={onClose} className="btn btn-sun">
            Log in
          </Link>
        )}
        <button type="button" onClick={() => setIsPlaying(!isPlaying)} className="btn btn-line">
          <MusicIcon className="h-4 w-4 fill-current" />
          {isPlaying ? 'Stop music' : 'Play music'}
        </button>
      </div>
    </Sheet>
  );
}
