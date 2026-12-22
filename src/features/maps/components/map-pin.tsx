/** The pin; its tip is at x, y. */
export function MapPin({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x - 15} ${y - 37})`}>
      <path
        d='M15 1C7 1 1 7 1 15c0 10 14 22 14 22s14-12 14-22C29 7 23 1 15 1z'
        strokeWidth='2'
        className='fill-foreground stroke-background'
      />
      <circle cx='15' cy='15' r='4.5' className='fill-background' />
    </g>
  );
}
