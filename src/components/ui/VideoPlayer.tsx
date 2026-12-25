'use client';

import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import styles from './video-player.module.css';

export interface Video {
  youtubeId: string;
  title: string;
}

/** Plays one of our YouTube Shorts over the page, while there is one to play. */
export default function VideoPlayer({ video, onClose }: { video: Video | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (video && !ref.current!.open) ref.current!.showModal();
  }, [video]);

  return (
    <dialog
      ref={ref}
      aria-label={video ? `Video: ${video.title}` : undefined}
      onClose={onClose}
      // A tap next to the video lands on the dialog itself.
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      className={styles.player}
    >
      <div className="flex items-center justify-between gap-4 pb-2 text-rice [--focus:var(--turmeric)]">
        <a
          href={`https://www.youtube.com/shorts/${video?.youtubeId}`}
          target="_blank"
          rel="noopener noreferrer"
          className="py-2.5 underline underline-offset-4"
        >
          Open on YouTube
        </a>
        <button
          type="button"
          onClick={() => ref.current?.close()}
          aria-label="Close video"
          className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-turmeric text-ink"
        >
          <X className="h-6 w-6" />
        </button>
      </div>
      {video && (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1&playsinline=1&rel=0`}
          title={`Video: ${video.title}`}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        />
      )}
    </dialog>
  );
}
