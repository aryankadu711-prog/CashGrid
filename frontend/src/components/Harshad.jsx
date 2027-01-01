import { useId } from 'react';
import arm from '../assets/harshad/arm.webp';
import body from '../assets/harshad/body.webp';
import hand from '../assets/harshad/hand.webp';
import head from '../assets/harshad/head.webp';
import jaw from '../assets/harshad/jaw.webp';

// How much of him to show: [left, top, width, height] in the 610 by 781 drawing.
const views = {
  full: [0, 0, 610, 770],
  waist: [0, 0, 610, 560],
  face: [172, 0, 256, 256],
};

// Harshad. One picture, cut into pieces that turn and slide, like a paper puppet.
// mood says what he does: 'calm', 'wave' (says hi), 'think' (looks up an answer) or 'talk'.
// The movements are at the end of index.css. They stop for people who asked their device for less motion.
export function Harshad({ mood = 'calm', view = 'full', className = '' }) {
  const lenses = useId(); // the page can show him more than once, and each needs its own name here
  const [left, top, width, height] = views[view];
  return (
    <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true" data-mood={mood} className={`harshad ${className}`}>
      <g transform={`translate(${-left} ${-top})`}>
        <g className="harshad-body">
          <image href={body} width="610" height="781" />

          <g className="harshad-head">
            <image href={head} x="180" y="4" width="240" height="296" />
            {/* The open mouth and the teeth. They lie behind the jaw, which slides down to show them. */}
            <g className="harshad-mouth">
              <path d="M270 207 Q287 212 305 217 T334 220 Q332 233 312 234 Q284 231 270 207 Z" fill="#3a0f10" />
              <path d="M276 208 Q290 213 305 217 T330 220 Q326 225 306 223 Q286 219 276 208 Z" fill="#f4ece4" />
            </g>
            <image className="harshad-jaw" href={jaw} x="250" y="200" width="105" height="72" />
            {/* A shine that slides over his sunglasses now and then. */}
            <clipPath id={lenses}>
              <ellipse cx="279" cy="149" rx="29" ry="23" transform="rotate(14 279 149)" />
              <ellipse cx="357" cy="166" rx="25" ry="25" transform="rotate(14 357 166)" />
            </clipPath>
            <g clipPath={`url(#${lenses})`}>
              <path className="harshad-shine" d="M200 200 L232 110 H250 L218 200 Z" fill="#ffffff" opacity="0.4" />
            </g>
          </g>

          {/* The forearm turns around his elbow, and the hand around his wrist. */}
          <g className="harshad-arm">
            <image className="harshad-hand" href={hand} x="205" y="445" width="179" height="125" />
            <image href={arm} x="56" y="440" width="204" height="146" />
          </g>
        </g>
      </g>
    </svg>
  );
}
