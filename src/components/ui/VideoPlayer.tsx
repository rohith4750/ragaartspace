'use client';

import React, { useState } from 'react';
import Close from '@mui/icons-material/Close';
import YouTube from '@mui/icons-material/YouTube';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Fab from '@mui/material/Fab';
import Stack from '@mui/material/Stack';

export interface Video {
  youtubeId: string;
  title: string;
}

/** Plays one of our YouTube Shorts over the page, while there is one to play. */
export default function VideoPlayer({ video, onClose }: { video: Video | null; onClose: () => void }) {
  // Keeps showing the last video while the window fades out.
  const [last, setLast] = useState(video);
  if (video && video !== last) setLast(video);
  const shown = video ?? last;

  return (
    <Dialog
      open={video !== null}
      onClose={onClose}
      aria-label={shown ? `Video: ${shown.title}` : undefined}
      slotProps={{
        backdrop: { sx: { bgcolor: 'rgb(24 6 4 / 0.9)' } },
        paper: {
          elevation: 0,
          sx: {
            m: 0,
            width: 'min(92vw, calc((100svh - 6rem) * 9 / 16))',
            maxWidth: 'none',
            maxHeight: 'none',
            overflow: 'visible',
            bgcolor: 'transparent',
          },
        },
      }}
    >
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', pb: 1 }}>
        <Button
          href={`https://www.youtube.com/shorts/${shown?.youtubeId}`}
          target="_blank"
          rel="noopener noreferrer"
          startIcon={<YouTube />}
          sx={{ color: 'primary.contrastText' }}
        >
          Open on YouTube
        </Button>
        <Fab size="small" color="secondary" onClick={onClose} aria-label="Close video" sx={{ width: 44, height: 44 }}>
          <Close />
        </Fab>
      </Stack>
      {shown && (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${shown.youtubeId}?autoplay=1&playsinline=1&rel=0`}
          title={`Video: ${shown.title}`}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          className="block aspect-[9/16] w-full rounded-3xl border-0 bg-black"
        />
      )}
    </Dialog>
  );
}
