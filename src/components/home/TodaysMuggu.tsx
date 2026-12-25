'use client';

import React, { useState } from 'react';
import Muggu from '@/components/ui/Muggu';
import { drawMuggu, type Muggu as Drawing } from '@/lib/muggu';
import styles from './home.module.css';

interface Props {
  today: Drawing;
  /** What lies on the muggu. */
  children: React.ReactNode;
}

/** A muggu that draws itself. The server picks today's one, and visitors can draw more. */
export default function TodaysMuggu({ today, children }: Props) {
  const [drawing, setDrawing] = useState(today);

  // The trays move a little with the mouse, as if they lay above the floor.
  const lean = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--lean-x', String((e.clientX - left) / width - 0.5));
    e.currentTarget.style.setProperty('--lean-y', String((e.clientY - top) / height - 0.5));
  };

  return (
    <div className={styles.art} onPointerMove={lean}>
      {/* The key makes a new drawing start from the beginning. */}
      <Muggu key={drawing.line} drawing={drawing} className={styles.muggu} />
      {children}
      <p className={styles.note}>
        <span className="max-lg:sr-only">A muggu welcomes you at a Telugu door. This one is new today.</span>{' '}
        <button
          type="button"
          onClick={() => setDrawing(drawMuggu(Math.floor(Math.random() * 2 ** 32)))}
          className="min-h-11 cursor-pointer font-semibold text-turmeric underline underline-offset-4 hover:text-rice"
        >
          Draw another<span className="max-lg:sr-only"> muggu</span>
        </button>
      </p>
    </div>
  );
}
