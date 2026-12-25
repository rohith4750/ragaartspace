'use client';

import React from 'react';
import { ImagePlus, Loader2, X } from 'lucide-react';

interface Props {
  /** Addresses of the photos chosen so far. */
  photos: string[];
  limit: number;
  isAdding: boolean;
  onAdd: (files: File[]) => void;
  onRemove: (photo: string) => void;
  /** For products, where the first photo is the main one. */
  onMakeMain?: (photo: string) => void;
}

/** Small previews of the chosen photos, with a button to add more. */
export default function PhotoPicker({ photos, limit, isAdding, onAdd, onRemove, onMakeMain }: Props) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])].slice(0, limit - photos.length);
    // Lets people pick the same photo again after removing it.
    e.target.value = '';
    if (files.length > 0) onAdd(files);
  };

  return (
    <div className="flex flex-wrap gap-3">
      {photos.map((photo, i) => (
        <div key={photo} className="relative w-20 space-y-1 text-center text-[11px]">
          <img
            src={photo}
            alt={`Photo ${i + 1}`}
            className="w-20 h-20 rounded-xl object-cover border border-[#EAE3DB]"
          />
          <button
            type="button"
            onClick={() => onRemove(photo)}
            aria-label={`Remove photo ${i + 1}`}
            className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-brand-dark text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
          {onMakeMain &&
            (i === 0 ? (
              <span className="font-semibold text-brand-dark">Main photo</span>
            ) : (
              <button
                type="button"
                onClick={() => onMakeMain(photo)}
                className="text-brand-accent hover:underline cursor-pointer"
              >
                Make main
              </button>
            ))}
        </div>
      ))}

      {photos.length < limit && (
        <label className="w-20 h-20 rounded-xl border border-dashed border-brand-accent bg-brand-light flex flex-col items-center justify-center gap-1 text-[11px] text-brand-dark/70 cursor-pointer focus-within:outline-2 focus-within:outline-brand-accent">
          {isAdding ? (
            <Loader2 className="w-5 h-5 animate-spin text-brand-accent" />
          ) : (
            <ImagePlus className="w-5 h-5 text-brand-accent" />
          )}
          Add photo
          <input
            type="file"
            accept="image/*"
            multiple
            disabled={isAdding}
            onChange={handleChange}
            className="sr-only"
          />
        </label>
      )}
    </div>
  );
}
