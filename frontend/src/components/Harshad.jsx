// Harshad, drawn by hand as an SVG. He blinks and breathes by himself, and mood adds to that:
// 'wave' (says hi), 'think' (looks up an answer) or 'talk' (gives one).
// The movements are at the end of index.css. They stop for people who asked their device for less motion.
// He is a picture, so his colours stay the same in light and dark mode.
export function Harshad({ mood = 'calm', className = '' }) {
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" data-mood={mood} className={`harshad ${className}`}>
      <g className="harshad-body">
        {/* The arm that waves is behind him. It turns around his shoulder. */}
        <g className="harshad-arm">
          <path d="M88 104 L103 76" stroke="#4f6fe3" strokeWidth="15" strokeLinecap="round" />
          <circle cx="106" cy="67" r="8.5" fill="#d99a6c" />
          <path d="M101 61 l-3 -7 M106 59 v-8 M111 61 l3 -6" stroke="#d99a6c" strokeWidth="4.5" strokeLinecap="round" />
        </g>

        {/* His hoodie, with a little rising price chart on it. */}
        <path d="M18 122 C18 96 36 88 60 88 C84 88 102 96 102 122 Z" fill="#4f6fe3" />
        <path d="M43 90 C46 102 74 102 77 90 L71 84 H49 Z" fill="#3d57bf" />
        <path d="M46 113 l8 -6 l7 4 l12 -9" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

        <g className="harshad-head">
          <path d="M51 76 h18 v12 c0 8 -18 8 -18 0 z" fill="#c4865a" />
          <circle cx="32" cy="56" r="6" fill="#d99a6c" />
          <circle cx="88" cy="56" r="6" fill="#d99a6c" />
          <rect x="33" y="26" width="54" height="57" rx="26" fill="#e2a878" />
          {/* Curly hair */}
          <g fill="#3a2b45">
            <circle cx="39" cy="36" r="10" />
            <circle cx="48" cy="26" r="11" />
            <circle cx="61" cy="22" r="12" />
            <circle cx="74" cy="27" r="11" />
            <circle cx="82" cy="37" r="9" />
          </g>
          {/* Eyes, with round glasses in front */}
          <g className="harshad-eyes" fill="#3a2b45">
            <circle cx="48" cy="55" r="3.6" />
            <circle cx="72" cy="55" r="3.6" />
          </g>
          <g fill="none" stroke="#f4b942" strokeWidth="2.5">
            <circle cx="48" cy="55" r="9.5" />
            <circle cx="72" cy="55" r="9.5" />
            <path d="M57.5 54 q2.5 -2 5 0" />
          </g>
          <path d="M43 42 q5 -3 10 0 M67 42 q5 -3 10 0" fill="none" stroke="#3a2b45" strokeWidth="2.5" strokeLinecap="round" />
          <path className="harshad-mouth" d="M51 69 Q60 79 69 69 Z" fill="#7c2d3a" stroke="#7c2d3a" strokeWidth="2" strokeLinejoin="round" />
        </g>
      </g>
    </svg>
  );
}
