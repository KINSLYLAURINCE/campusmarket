const palette = {
  ink: '#14201f',
  chalk: '#edf2f0',
  amber: '#f0a202',
  blue: '#2f5d9e',
  teal: '#2a9d8f',
  paper: '#f7f8f6',
}

function Bike() {
  return (
    <g>
      <circle cx="112" cy="178" r="42" fill="none" stroke={palette.ink} strokeWidth="7" />
      <circle cx="288" cy="178" r="42" fill="none" stroke={palette.ink} strokeWidth="7" />
      <path
        d="M112 178 L166 104 L224 178 L112 178 M166 104 L204 104 L288 178 M204 104 L224 178"
        fill="none"
        stroke={palette.blue}
        strokeWidth="7"
        strokeLinejoin="round"
      />
      <path d="M196 100 L184 82 L210 82" fill="none" stroke={palette.ink} strokeWidth="6" strokeLinecap="round" />
      <circle cx="224" cy="178" r="8" fill={palette.amber} />
    </g>
  )
}

function Book() {
  return (
    <g>
      <rect x="96" y="72" width="188" height="132" rx="6" fill={palette.blue} />
      <rect x="110" y="60" width="188" height="132" rx="6" fill={palette.chalk} stroke={palette.ink} strokeWidth="4" />
      <path d="M138 60 V192 M152 92 H266 M152 116 H240" stroke={palette.ink} strokeWidth="4" strokeLinecap="round" />
      <path d="M278 82 L300 68 L300 194 L278 184 Z" fill={palette.amber} />
    </g>
  )
}

function Lamp() {
  return (
    <g>
      <path d="M104 204 H214" stroke={palette.ink} strokeWidth="8" strokeLinecap="round" />
      <path d="M160 204 L160 118 L214 72" fill="none" stroke={palette.blue} strokeWidth="8" strokeLinecap="round" />
      <path d="M214 72 L278 96 L252 146 L196 112 Z" fill={palette.amber} stroke={palette.ink} strokeWidth="4" />
      <path d="M214 122 L224 196" stroke={palette.ink} strokeWidth="4" />
      <circle cx="160" cy="118" r="9" fill={palette.ink} />
    </g>
  )
}

function Speaker() {
  return (
    <g>
      <rect x="132" y="48" width="136" height="164" rx="26" fill={palette.ink} />
      <circle cx="200" cy="106" r="34" fill={palette.blue} stroke={palette.chalk} strokeWidth="5" />
      <circle cx="200" cy="106" r="12" fill={palette.amber} />
      <circle cx="200" cy="172" r="22" fill="none" stroke={palette.teal} strokeWidth="6" />
      <path d="M186 194 H214" stroke={palette.chalk} strokeWidth="5" strokeLinecap="round" />
    </g>
  )
}

function Tools() {
  return (
    <g>
      <rect x="86" y="76" width="218" height="34" rx="5" fill={palette.amber} stroke={palette.ink} strokeWidth="4" />
      <path d="M112 110 V94 M136 110 V94 M160 110 V94 M184 110 V94 M208 110 V94 M232 110 V94 M256 110 V94 M280 110 V94" stroke={palette.ink} strokeWidth="3" />
      <circle cx="168" cy="170" r="38" fill="none" stroke={palette.blue} strokeWidth="7" />
      <path d="M168 132 L210 208 L126 208 Z" fill="none" stroke={palette.ink} strokeWidth="6" strokeLinejoin="round" />
      <circle cx="168" cy="170" r="7" fill={palette.amber} />
    </g>
  )
}

function Bag() {
  return (
    <g>
      <path d="M136 92 C136 54 264 54 264 92" fill="none" stroke={palette.ink} strokeWidth="8" />
      <rect x="112" y="88" width="176" height="128" rx="28" fill={palette.blue} stroke={palette.ink} strokeWidth="5" />
      <path d="M156 88 V70 M244 88 V70" stroke={palette.ink} strokeWidth="8" strokeLinecap="round" />
      <rect x="150" y="142" width="100" height="48" rx="12" fill={palette.chalk} />
      <path d="M176 166 H224" stroke={palette.amber} strokeWidth="7" strokeLinecap="round" />
    </g>
  )
}

const shapes = {
  bike: Bike,
  book: Book,
  lamp: Lamp,
  speaker: Speaker,
  tools: Tools,
  bag: Bag,
}

export default function ListingVisual({ art, imageUrl, title, className = '' }) {
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={title}
        loading="lazy"
        className={`h-full w-full object-cover ${className}`}
      />
    )
  }

  const Shape = shapes[art] || Bag

  return (
    <svg
      viewBox="0 0 400 260"
      role="img"
      aria-label={title}
      className={`h-full w-full ${className}`}
      preserveAspectRatio="xMidYMid slice"
    >
      <rect width="400" height="260" fill={palette.paper} />
      <path d="M0 52 H400 M0 130 H400 M0 208 H400 M80 0 V260 M200 0 V260 M320 0 V260" stroke={palette.ink} strokeOpacity="0.06" strokeWidth="1" />
      <circle cx="352" cy="36" r="44" fill={palette.amber} fillOpacity="0.18" />
      <Shape />
    </svg>
  )
}
