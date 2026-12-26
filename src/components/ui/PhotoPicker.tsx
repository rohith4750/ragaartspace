'use client';

import React from 'react';
import AddPhotoAlternate from '@mui/icons-material/AddPhotoAlternate';
import Close from '@mui/icons-material/Close';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';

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

const SIZE = 88;

/** Small previews of the chosen photos, with a button to add more. */
export default function PhotoPicker({ photos, limit, isAdding, onAdd, onRemove, onMakeMain }: Props) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])].slice(0, limit - photos.length);
    // Lets people pick the same photo again after removing it.
    e.target.value = '';
    if (files.length > 0) onAdd(files);
  };

  return (
    <Stack direction="row" useFlexGap spacing={2} sx={{ flexWrap: 'wrap' }}>
      {photos.map((photo, i) => (
        <Stack key={photo} spacing={0.5} sx={{ position: 'relative', width: SIZE, alignItems: 'center' }}>
          <Box
            component="img"
            src={photo}
            alt={`Photo ${i + 1}`}
            sx={{ width: SIZE, height: SIZE, borderRadius: 1, objectFit: 'cover' }}
          />
          <IconButton
            onClick={() => onRemove(photo)}
            aria-label={`Remove photo ${i + 1}`}
            sx={{ position: 'absolute', top: -14, right: -14 }}
          >
            <Close sx={{ fontSize: 26, p: 0.5, borderRadius: '50%', bgcolor: 'text.primary', color: '#fff' }} />
          </IconButton>
          {onMakeMain &&
            (i === 0 ? (
              <Chip size="small" color="secondary" label="Main" />
            ) : (
              <Button size="small" onClick={() => onMakeMain(photo)} sx={{ px: 0.5 }}>
                Make main
              </Button>
            ))}
        </Stack>
      ))}

      {photos.length < limit && (
        <Button
          component="label"
          role={undefined}
          tabIndex={-1}
          variant="outlined"
          disabled={isAdding}
          sx={{
            flexDirection: 'column',
            gap: 0.5,
            width: SIZE,
            height: SIZE,
            p: 0,
            borderRadius: 1,
            borderStyle: 'dashed',
            fontSize: '0.8125rem',
            bgcolor: 'var(--rice)',
            '&:focus-within': { outline: '3px solid', outlineColor: 'primary.main' },
          }}
        >
          {isAdding ? <CircularProgress size={24} /> : <AddPhotoAlternate />}
          Add photo
          <input
            type="file"
            accept="image/*"
            multiple
            disabled={isAdding}
            onChange={handleChange}
            className="sr-only"
          />
        </Button>
      )}
    </Stack>
  );
}
