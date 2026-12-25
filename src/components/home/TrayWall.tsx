'use client';

import React, { useRef, useState } from 'react';
import Image from 'next/image';
import { ImagePlus } from 'lucide-react';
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
        <fieldset className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <legend className="float-left font-semibold">Try your wall colour</legend>
          <span className="flex flex-wrap">
            {WALLS.map((wall) => (
              <label key={wall.name} className={styles.swatch} title={wall.name}>
                <input
                  type="radio"
                  name="wall"
                  checked={!photo && color === wall.color}
                  onChange={() => showColor(wall.color)}
                />
                <span style={{ backgroundColor: wall.color }} />
                <span className="sr-only">{wall.name}</span>
              </label>
            ))}
            <label className={styles.swatch} title="Any colour">
              <input type="color" value={color} onChange={(e) => showColor(e.target.value)} />
              <span className={styles.anyColor} />
              <span className="sr-only">Any colour</span>
            </label>
          </span>
        </fieldset>
        <label className={styles.wallPhoto}>
          <input type="file" accept="image/*" onChange={showPhoto} />
          <ImagePlus className="h-5 w-5" aria-hidden="true" />
          Use a photo of your wall
        </label>
        {error && (
          <p role="alert" className="basis-full text-turmeric">
            {error}
          </p>
        )}
      </div>
    </>
  );
}
