import { cn } from '@/lib/utils';

// The four pieces of the "N", left to right, and the flat shadows two of them cast.
const PIECE_1 = '11.5,0 30.2,0 30.2,66.3 41.9,66.3 20.85,100 0,66.3 11.5,66.3'; // red down arrow
const PIECE_2 = '11.5,0 30.2,0 57.9,43.5 57.9,51.2'; // red diagonal
const SHADOW_1_ON_2 = '30.2,0 35,26.5 30.2,21.2';
const PIECE_3 = '42.1,48.8 42.1,56.5 69.8,100 88.5,100'; // green diagonal
const PIECE_4 = '79.15,0 100,33.7 88.5,33.7 88.5,100 69.8,100 69.8,33.7 58.1,33.7'; // green up arrow
const SHADOW_3_ON_4 = '69.8,73.5 88.5,100 69.8,79.4';

/**
 * Numbers Go Up brand mark: a red down arrow and a green up arrow joined by two folded
 * diagonals into an "N". Matches app/art/branding-new.jpeg; source SVG in app/art/brand/.
 *
 * Layering, bottom to top: 2 (shadow red) with the flat shadow cast by 1, then 1 (light red);
 * 4 (shadow green) with the flat shadow cast by 3, then 3 (light green).
 *
 * - `color` (default): red and green, reads on light and dark backgrounds alike.
 * - `mono`: single colour from `currentColor`, with the cast shadows darkened.
 */
export function BrandMark({
  variant = 'color',
  className,
  title,
}: {
  variant?: 'color' | 'mono';
  className?: string;
  title?: string;
}) {
  const mono = variant === 'mono';
  const fill = (color: string) => (mono ? 'currentColor' : color);
  const shadow = (color: string) => (mono ? { fill: '#000', fillOpacity: 0.25 } : { fill: color });
  return (
    <svg
      viewBox="0 0 100 100"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('shrink-0', className)}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <polygon fill={fill('#9d1f22')} points={PIECE_2} />
      <polygon {...shadow('#7a1a1b')} points={SHADOW_1_ON_2} />
      <polygon fill={fill('#d52728')} points={PIECE_1} />
      <polygon fill={fill('#3a7d48')} points={PIECE_4} />
      <polygon {...shadow('#2d6238')} points={SHADOW_3_ON_4} />
      <polygon fill={fill('#40a060')} points={PIECE_3} />
    </svg>
  );
}

/** The lowercase "numbers go up" wordmark, navy on light and near-white on dark. */
export function BrandWordmark({ className }: { className?: string }) {
  return (
    <span className={cn('font-brand font-extrabold lowercase tracking-[-0.01em] text-brand-navy dark:text-slate-50 whitespace-nowrap', className)}>
      numbers go up
    </span>
  );
}

/** Mark and wordmark side by side. Size it with a text size class; the mark follows. */
export function BrandLogo({ className, markClassName }: { className?: string; markClassName?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-[0.4em] leading-none', className)}>
      <BrandMark className={cn('h-[1.15em] w-[1.15em]', markClassName)} />
      <BrandWordmark />
    </span>
  );
}
