'use client';

import React, { useRef, useState } from 'react';

/** The photos of a product. Swipe them on a phone, or pick one from the small ones below. */
export default function ProductGallery({ photos, title }: { photos: string[]; title: string }) {
  const strip = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);

  const show = (index: number) =>
    strip.current?.scrollTo({ left: index * strip.current.clientWidth, behavior: 'smooth' });

  return (
    <div className="space-y-3">
      <div
        ref={strip}
        onScroll={(e) => setCurrent(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex overflow-x-auto snap-x snap-mandatory rounded-xl border border-[#EAE3DB] bg-brand-light [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {photos.map((photo, i) => (
          <img
            key={photo}
            src={photo}
            alt={i === 0 ? title : `${title}, photo ${i + 1}`}
            className="w-full shrink-0 snap-center aspect-square object-contain"
          />
        ))}
      </div>

      {photos.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {photos.map((photo, i) => (
            <button
              key={photo}
              type="button"
              onClick={() => show(i)}
              aria-label={`Show photo ${i + 1} of ${photos.length}`}
              aria-current={i === current}
              className={`w-14 h-14 md:w-16 md:h-16 rounded-lg overflow-hidden border-2 cursor-pointer ${
                i === current ? 'border-brand-accent' : 'border-[#EAE3DB]'
              }`}
            >
              <img src={photo} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
