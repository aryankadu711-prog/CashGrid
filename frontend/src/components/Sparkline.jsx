const WIDTH = 100;
const HEIGHT = 40;

// A small line chart. prices is a list of numbers, oldest first.
// SVG counts y from the top down, so the highest price gets the smallest y.
export function Sparkline({ prices }) {
  if (prices.length < 2) return null; // one point is not a line

  const highest = Math.max(...prices);
  const lowest = Math.min(...prices);
  const range = highest - lowest || 1; // never divide by 0, even if the price stood still

  const points = prices.map((price, index) => {
    const x = (index / (prices.length - 1)) * WIDTH;
    const y = ((highest - price) / range) * HEIGHT;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  return (
    <svg
      viewBox={`0 -2 ${WIDTH} ${HEIGHT + 4}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      className="block h-16 w-full"
    >
      {/* The same line, closed along the bottom, makes the faint area under it. */}
      <polygon points={`0,${HEIGHT + 2} ${points.join(' ')} ${WIDTH},${HEIGHT + 2}`} fill="currentColor" opacity="0.1" />
      <polyline
        points={points.join(' ')}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
