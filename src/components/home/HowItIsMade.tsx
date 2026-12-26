'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import ArrowForward from '@mui/icons-material/ArrowForward';
import PlayArrow from '@mui/icons-material/PlayArrow';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import Typography from '@mui/material/Typography';
import VideoPlayer from '@/components/ui/VideoPlayer';
import styles from './home.module.css';
import castPhoto from './photos/step-cast.webp';
import packPhoto from './photos/step-pack.webp';
import paintPhoto from './photos/step-paint.webp';
import unmouldPhoto from './photos/step-unmould.webp';

// The videos are Shorts on our YouTube channel.
const STEPS = [
  { title: 'Cast', text: 'We fill the mould.', photo: castPhoto, youtubeId: 'c73oFEL9QOI' },
  { title: 'Unmould', text: 'Out comes a white Ganesha.', photo: unmouldPhoto, youtubeId: 'iB5KRQLESzc' },
  { title: 'Paint', text: 'Every detail is done by hand.', photo: paintPhoto, youtubeId: 'hNORfxj5eF8' },
  { title: 'Pack', text: 'Painted, or as a kit to paint yourself.', photo: packPhoto, youtubeId: 'cfLjytRiOSE' },
];

export default function HowItIsMade() {
  const [playing, setPlaying] = useState<(typeof STEPS)[number] | null>(null);

  return (
    <section aria-labelledby="how-it-is-made" className="bg-wood text-rice [--focus:var(--turmeric)]">
      <div className={`wrap ${styles.made}`}>
        <div>
          <Typography variant="h1" component="h2" id="how-it-is-made">
            How a Little Ganesha is made
          </Typography>
          <Typography sx={{ mt: 1.5, maxWidth: '30rem', fontSize: '1.0625rem', lineHeight: 1.625 }}>
            Four short videos from our table. Tap one to watch.
          </Typography>
          <Button color="secondary" endIcon={<ArrowForward />} component={Link} href="/blog" sx={{ mt: 1, ml: -1.5, px: 1.5 }}>
            See all videos
          </Button>
        </div>
        <ol className={`row-scroll ${styles.steps}`}>
          {STEPS.map((step, i) => (
            <li key={step.title} className={styles.step}>
              <ButtonBase
                onClick={() => setPlaying(step)}
                aria-label={`Watch step ${i + 1}: ${step.title}`}
                className={styles.stepVideo}
              >
                {/* The line of a muggu, going around each video as if it were a dot. */}
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className={styles.stepLine}
                >
                  <path d="M0 50C9 -16 91 -16 100 50M0 50C9 116 91 116 100 50" />
                </svg>
                <span className={styles.stepPhoto}>
                  <Image src={step.photo} alt="" sizes="(min-width: 1024px) 14vw, 38vw" />
                  <span className={styles.playMark}>
                    <PlayArrow />
                  </span>
                </span>
              </ButtonBase>
              <Typography variant="h3">
                {i + 1}. {step.title}
              </Typography>
              <Typography variant="body2" sx={{ mt: 0.5, px: 1 }}>
                {step.text}
              </Typography>
            </li>
          ))}
        </ol>
      </div>
      <VideoPlayer video={playing} onClose={() => setPlaying(null)} />
    </section>
  );
}
