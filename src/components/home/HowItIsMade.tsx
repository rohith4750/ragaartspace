'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Play } from 'lucide-react';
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
          <h2 id="how-it-is-made" className="title">
            How a Little Ganesha is made
          </h2>
          <p className="mt-3 max-w-[30rem] text-[1.0625rem] leading-relaxed">
            Four short videos from our table. Tap one to watch.
          </p>
          <Link
            href="/blog"
            className="mt-2 inline-block py-2 font-semibold text-turmeric underline underline-offset-4 hover:text-rice"
          >
            See all videos
          </Link>
        </div>
        <ol className={`row-scroll ${styles.steps}`}>
          {STEPS.map((step, i) => (
            <li key={step.title} className={styles.step}>
              <button
                type="button"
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
                    <Play className="h-5 w-5 translate-x-0.5 fill-current" aria-hidden="true" />
                  </span>
                </span>
              </button>
              <h3 className="title-small">
                {i + 1}. {step.title}
              </h3>
              <p className="mt-1 px-2 text-[0.9375rem] leading-snug">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
      <VideoPlayer video={playing} onClose={() => setPlaying(null)} />
    </section>
  );
}
