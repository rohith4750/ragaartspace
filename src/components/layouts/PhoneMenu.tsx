'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import Close from '@mui/icons-material/Close';
import Pause from '@mui/icons-material/Pause';
import PlayArrow from '@mui/icons-material/PlayArrow';
import Button from '@mui/material/Button';
import CardActionArea from '@mui/material/CardActionArea';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import Typography from '@mui/material/Typography';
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
  const MusicIcon = isPlaying ? Pause : PlayArrow;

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
        <IconButton color="inherit" onClick={onClose} aria-label="Close menu" className="-mr-2">
          <Close />
        </IconButton>
      </div>

      <ul className="grid grid-cols-2 gap-2">
        {CATEGORIES.map((name) => (
          <li key={name}>
            <CardActionArea
              component={ShopLink}
              href={categoryUrl(name)}
              onClick={onClose}
              className={`flex h-[5.5rem] items-center gap-2.5 rounded-3xl p-2 pr-3 ${CATEGORY_LOOK[name].color}`}
            >
              <span className="h-full w-12 shrink-0 overflow-hidden rounded-full">
                <Image src={CATEGORY_LOOK[name].photo} alt="" sizes="48px" className="h-full w-full object-cover" />
              </span>
              <span className="font-display text-lg font-semibold leading-tight">{name}</span>
            </CardActionArea>
          </li>
        ))}
      </ul>

      <List sx={{ mt: 1 }}>
        {links.map(({ href, label }) => (
          <ListItem key={href} disablePadding divider sx={{ borderColor: 'rgb(255 246 230 / 0.2)' }}>
            <ListItemButton component={Link} href={href} onClick={onClose} sx={{ px: 0.5 }}>
              <Typography variant="h5" component="span">
                {label}
              </Typography>
            </ListItemButton>
          </ListItem>
        ))}
      </List>

      <div className="mt-auto flex flex-wrap gap-2.5 pt-5">
        {session ? (
          <Button variant="outlined" color="inherit" onClick={() => signOut({ callbackUrl: '/' })}>
            Log out
          </Button>
        ) : (
          <Button variant="contained" color="secondary" component={Link} href="/login" onClick={onClose}>
            Log in
          </Button>
        )}
        <Button
          variant="outlined"
          color="inherit"
          startIcon={<MusicIcon />}
          onClick={() => setIsPlaying(!isPlaying)}
        >
          {isPlaying ? 'Stop music' : 'Play music'}
        </Button>
      </div>
    </Sheet>
  );
}
