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
        <div key={photo} className="relative w-21 text-center text-[0.8125rem]">
          <img
            src={photo}
            alt={`Photo ${i + 1}`}
            className="h-21 w-21 rounded-2xl object-cover"
          />
          <button
            type="button"
            onClick={() => onRemove(photo)}
            aria-label={`Remove photo ${i + 1}`}
            className="absolute -right-3 -top-3 flex h-11 w-11 cursor-pointer items-center justify-center"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-rice">
              <X className="h-4 w-4" />
            </span>
          </button>
          {onMakeMain &&
            (i === 0 ? (
              <span className="font-semibold">Main photo</span>
            ) : (
              <button
                type="button"
                onClick={() => onMakeMain(photo)}
                className="cursor-pointer font-semibold text-kumkum underline underline-offset-2"
              >
                Make main
              </button>
            ))}
        </div>
      ))}

      {photos.length < limit && (
        <label className="flex h-21 w-21 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-kumkum/50 bg-rice text-[0.8125rem] font-semibold transition-colors focus-within:outline-3 focus-within:outline-kumkum hover:border-kumkum">
          {isAdding ? (
            <Loader2 className="h-6 w-6 animate-spin text-kumkum" />
          ) : (
            <ImagePlus className="h-6 w-6 text-kumkum" />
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
