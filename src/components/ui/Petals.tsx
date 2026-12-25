import type { CSSProperties } from 'react';
import styles from './petals.module.css';

/** Marigold petals that fall over the page once, for a happy moment. */
export default function Petals() {
  return (
    <div className={styles.petals} aria-hidden="true">
      {Array.from({ length: 36 }, (_, i) => (
        <i
          key={i}
          style={
            {
              left: `${(i * 37) % 101}%`,
              animationDelay: `${((i * 13) % 17) / 9}s`,
              animationDuration: `${3 + ((i * 7) % 11) / 5}s`,
              '--drift': `${((i * 29) % 13) - 6}rem`,
              '--turn': `${540 + ((i * 53) % 7) * 90}deg`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
