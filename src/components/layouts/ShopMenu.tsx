'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import ExpandMore from '@mui/icons-material/ExpandMore';
import CardActionArea from '@mui/material/CardActionArea';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { CATEGORY_LOOK } from '@/components/gallery/category-look';
import { CATEGORIES, CATEGORY_TEXT, categoryUrl } from '@/lib/shop';
import ShopLink from './ShopLink';
import styles from './navbar.module.css';

/** The shop link of the menu on a computer. It opens a panel with everything we make. */
export default function ShopMenu({ isCurrent }: { isCurrent: boolean }) {
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);

  return (
    <div
      className="flex h-full items-center"
      onPointerEnter={(e) => e.pointerType === 'mouse' && setIsOpen(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && close()}
      onKeyDown={(e) => e.key === 'Escape' && close()}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && close()}
    >
      <ShopLink href="/shop" onClick={close} aria-current={isCurrent ? 'page' : undefined} className={styles.link}>
        Shop
      </ShopLink>
      <IconButton
        color="inherit"
        // A mouse has already opened it on the way to this button.
        onClick={(e) => setIsOpen(!isOpen || (e.nativeEvent as PointerEvent).pointerType === 'mouse')}
        aria-expanded={isOpen}
        aria-label="Show what we make"
        className="w-9 pointer-coarse:w-11"
      >
        <ExpandMore className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </IconButton>

      {isOpen && (
        <Paper square elevation={0} className={styles.panel}>
          <ul className="wrap grid grid-cols-4 gap-4 py-5">
            {CATEGORIES.map((name) => (
              <li key={name}>
                <CardActionArea
                  component={ShopLink}
                  href={categoryUrl(name)}
                  onClick={close}
                  className={`group flex h-full items-center gap-4 rounded-[1.75rem] p-3 pr-4 ${CATEGORY_LOOK[name].color}`}
                >
                  <span className="h-32 w-[5.25rem] shrink-0 overflow-hidden rounded-full">
                    <Image
                      src={CATEGORY_LOOK[name].photo}
                      alt=""
                      sizes="84px"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                  </span>
                  <span>
                    <Typography variant="h6" component="span" sx={{ display: 'block' }}>
                      {name}
                    </Typography>
                    <Typography variant="body2" component="span" sx={{ display: 'block', mt: 0.5 }}>
                      {CATEGORY_TEXT[name]}
                    </Typography>
                  </span>
                </CardActionArea>
              </li>
            ))}
          </ul>
        </Paper>
      )}
    </div>
  );
}
