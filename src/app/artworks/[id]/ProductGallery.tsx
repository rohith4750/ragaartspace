'use client';

import React, { useRef, useState, ViewTransition } from 'react';
import ButtonBase from '@mui/material/ButtonBase';
import Photo from '@/components/ui/Photo';

interface Props {
  id: string;
  photos: string[];
  title: string;
}

/** The photos of a product. Swipe them on a phone, or pick one from the small ones below. */
export default function ProductGallery({ id, photos, title }: Props) {
  const strip = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);

  const show = (index: number) =>
    strip.current?.scrollTo({ left: index * strip.current.clientWidth, behavior: 'smooth' });

  return (
    <div>
      {/* The photo flies here from the card in the shop. */}
      <ViewTransition name={`photo-${id}`} share="photo" default="none">
        <div
          ref={strip}
          onScroll={(e) =>
            setCurrent(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))
          }
          className="flex aspect-square w-full snap-x snap-mandatory overflow-x-auto rounded-3xl bg-rice [scrollbar-width:none] lg:rounded-[2rem] [&::-webkit-scrollbar]:hidden"
        >
          {photos.map((photo, i) => (
            <Photo
              key={photo}
              src={photo}
              alt={i === 0 ? title : `${title}, photo ${i + 1}`}
              sizes="(min-width: 44rem) 40rem, 100vw"
              isFirst={i === 0}
              className="h-full w-full shrink-0 snap-center object-contain"
            />
          ))}
        </div>
      </ViewTransition>

      {photos.length > 1 && (
        <div className="mt-2.5 flex flex-wrap gap-2">
          {photos.map((photo, i) => (
            <ButtonBase
              key={photo}
              onClick={() => show(i)}
              aria-label={`Show photo ${i + 1} of ${photos.length}`}
              aria-current={i === current}
              className={`h-14 w-14 overflow-hidden rounded-2xl border-[3px] border-solid transition-colors lg:h-16 lg:w-16 ${i === current ? 'border-kumkum' : 'border-transparent'}`}
            >
              <Photo src={photo} alt="" sizes="4rem" className="h-full w-full object-cover" />
            </ButtonBase>
          ))}
        </div>
      )}
    </div>
  );
}
