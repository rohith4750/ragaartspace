'use client';

import React, { useRef, useState } from 'react';
import Image from 'next/image';
import AddPhotoAlternateOutlined from '@mui/icons-material/AddPhotoAlternateOutlined';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { shrinkPhoto } from '@/lib/shrink-photo';
import styles from './home.module.css';
import trayDancer from './photos/tray-dancer.webp';
import trayGarden from './photos/tray-garden.webp';
import trayMuggu from './photos/tray-muggu.webp';
import trayParrot from './photos/tray-parrot.webp';

const TRAYS = [
  { photo: trayParrot, alt: 'Tray with a woman and her parrot' },
  { photo: trayGarden, alt: 'Yellow tray with a woman picking flowers' },
  { photo: trayMuggu, alt: 'Tray with a woman drawing a muggu' },
  { photo: trayDancer, alt: 'Yellow tray with a woman beside a white muggu' },
];

const WALLS = [
  { name: 'Green', color: '#9BB089' },
  { name: 'White', color: '#EEE9DF' },
  { name: 'Cream', color: '#E2CA9B' },
  { name: 'Grey', color: '#A0A6AA' },
  { name: 'Blue', color: '#79ADCA' },
  { name: 'Brick', color: '#A4452E' },
];

/** Our trays on a wall. Visitors can give it the colour, or a photo, of their own wall. */
export default function TrayWall() {
  const wall = useRef<HTMLDivElement>(null);
  const [color, setColor] = useState(WALLS[0].color);
  const [photo, setPhoto] = useState<string | null>(null);
  const [error, setError] = useState('');

  // The trays swing on their nails, as if someone just hung them on this wall.
  const swing = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    [...wall.current!.children].forEach((tray, i) =>
      tray.animate(
        { rotate: ['0deg', '6deg', '-4deg', '2.5deg', '-1deg', '0deg'] },
        { duration: 1500, delay: i * 70, easing: 'ease-in-out' }
      )
    );
  };

  const showColor = (newColor: string) => {
    if (photo) URL.revokeObjectURL(photo);
    setPhoto(null);
    setError('');
    setColor(newColor);
    swing();
  };

  const showPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // So that the same photo can be chosen again.
    if (!file) return;
    setError('');
    try {
      const smaller = await shrinkPhoto(file, 1800);
      if (photo) URL.revokeObjectURL(photo);
      setPhoto(URL.createObjectURL(smaller));
      swing();
    } catch (error) {
      setError((error as Error).message);
    }
  };

  return (
    <>
      <div
        ref={wall}
        className={styles.wall}
        style={{
          backgroundColor: color,
          backgroundImage: photo ? `url(${photo})` : undefined,
        }}
      >
        {TRAYS.map(({ photo: tray, alt }) => (
          <span key={alt} className={styles.hanging}>
            <Image src={tray} alt={alt} sizes="(min-width: 1024px) 12vw, 22vw" />
          </span>
        ))}
      </div>

      <div className={styles.wallChoice}>
        <Typography id="wall-colour" sx={{ fontWeight: 600 }}>
          Try your wall colour
        </Typography>
        <Stack direction="row" sx={{ flexWrap: 'wrap' }}>
          <RadioGroup
            row
            name="wall"
            aria-labelledby="wall-colour"
            value={photo ? '' : color}
            onChange={(_, newColor) => showColor(newColor)}
          >
            {WALLS.map(({ name, color: wallColor }) => (
              <Tooltip key={name} title={name}>
                <Radio
                  value={wallColor}
                  icon={<Swatch background={wallColor} />}
                  checkedIcon={<Swatch background={wallColor} isChosen />}
                  slotProps={{ input: { 'aria-label': name } }}
                  sx={{ width: 44, height: 44 }}
                />
              </Tooltip>
            ))}
          </RadioGroup>
          <Tooltip title="Any colour">
            <IconButton component="label" color="inherit">
              <Swatch background="conic-gradient(#e33, #fb3, #7c3, #3bb, #46d, #c4c, #e33)" />
              <input
                type="color"
                value={color}
                onChange={(e) => showColor(e.target.value)}
                aria-label="Any colour"
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
            </IconButton>
          </Tooltip>
        </Stack>
        <Button component="label" color="inherit" startIcon={<AddPhotoAlternateOutlined />} sx={{ px: 1.5 }}>
          Use a photo of your wall
          <input type="file" accept="image/*" onChange={showPhoto} className="sr-only" />
        </Button>
        {error && (
          <Alert severity="error" sx={{ flexBasis: '100%', my: 1 }}>
            {error}
          </Alert>
        )}
      </div>
    </>
  );
}

function Swatch({ background, isChosen = false }: { background: string; isChosen?: boolean }) {
  return (
    <Box
      component="span"
      sx={{
        width: 30,
        height: 30,
        border: '2px solid rgb(255 255 255 / 0.55)',
        borderRadius: '50%',
        background,
        outline: isChosen ? '3px solid' : 'none',
        outlineColor: (theme) => theme.palette.secondary.main,
        outlineOffset: 2,
      }}
    />
  );
}
