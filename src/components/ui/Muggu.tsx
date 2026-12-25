import { drawMuggu, type Muggu as Drawing } from '@/lib/muggu';

/** A muggu that draws itself, in the colour of the text around it. */
export default function Muggu({ drawing, className = '' }: { drawing: Drawing | number; className?: string }) {
  const { line, dots, reach } = typeof drawing === 'number' ? drawMuggu(drawing, true) : drawing;
  return (
    <svg
      viewBox={`${-reach} ${-reach} ${reach * 2} ${reach * 2}`}
      className={`muggu ${className}`}
      aria-hidden="true"
    >
      <path d={dots.map(([x, y]) => `M${x} ${y}h0`).join('')} className="muggu-dots" />
      <path d={line} pathLength={1} className="muggu-line" />
    </svg>
  );
}
