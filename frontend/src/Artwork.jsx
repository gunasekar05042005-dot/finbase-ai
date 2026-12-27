import React from 'react'

// Decorative card artwork, drawn as SVG so it stays sharp at mobile sizes.
export default function Artwork() {
  return (
    <svg className="art" viewBox="0 0 410 252" aria-hidden="true">
      <defs>
        <linearGradient id="glass" x2=".9" y2="1">
          <stop stopColor="#b6ffe7" />
          <stop offset=".38" stopColor="#54dfb9" />
          <stop offset="1" stopColor="#229a96" />
        </linearGradient>
        <linearGradient id="ink" x2=".8" y2=".9">
          <stop stopColor="#326775" />
          <stop offset=".55" stopColor="#153344" />
          <stop offset="1" stopColor="#0c2130" />
        </linearGradient>
        <linearGradient id="shine" x2=".7" y2="1">
          <stop stopColor="#c4fff3" />
          <stop offset="1" stopColor="#1d5a69" />
        </linearGradient>
        <clipPath id="bank">
          <rect width="190" height="115" rx="15" />
        </clipPath>
      </defs>
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth=".7"
        opacity=".34"
        transform="rotate(-19 214 124)"
      >
        <ellipse cx="212" cy="132" rx="189" ry="64" strokeDasharray="2 5" />
        <ellipse cx="212" cy="132" rx="163" ry="95" />
        <ellipse cx="212" cy="132" rx="178" ry="106" strokeDasharray="2 6" />
      </g>
      <g transform="translate(163 24) rotate(15)">
        <rect y="4" width="190" height="115" rx="15" fill="#174b5e" />
        <rect width="190" height="115" rx="15" fill="url(#ink)" stroke="url(#shine)" />
        <g clipPath="url(#bank)" stroke="#6cf3d2" strokeWidth=".7" opacity=".44" fill="none">
          {Array.from({ length: 22 }, (_, i) => (
            <path key={i} d={`M30 ${-50 + i * 6} Q125 ${95 + i * 5} 235 ${-25 + i * 7}`} />
          ))}
        </g>
        <circle cx="147" cy="87" r="12" fill="#81fadc" opacity=".85" />
        <circle cx="161" cy="87" r="12" fill="#9acefc" opacity=".65" />
      </g>
      <g
        style={{ filter: 'drop-shadow(4px 12px 13px #001c2480)' }}
        transform="translate(73 100) rotate(-14)"
      >
        <rect y="4" width="190" height="115" rx="15" fill="#176862" />
        <rect
          width="190"
          height="115"
          rx="15"
          fill="url(#glass)"
          stroke="#baffef"
          strokeWidth="1.2"
        />
        <g clipPath="url(#bank)" stroke="#d5fff5" opacity=".55" fill="none" strokeWidth=".75">
          {Array.from({ length: 24 }, (_, i) => (
            <path
              key={i}
              d={`M-5 ${124 + i * 4} C90 ${142 - i * 3} 145 ${-15 + i * 6} 220 ${12 + i * 3}`}
            />
          ))}
        </g>
        <g fill="#10534e" transform="translate(15 13) scale(.81)">
          <path d="M3 12 12 3h22l-8 9zM3 25l9-9h15l-8 9zM3 25h9l-9 9z" />
        </g>
        <g fill="none" stroke="#12645c" strokeWidth="2" strokeLinecap="round">
          <path d="M157 21q4 4 0 8M162 18q6 7 0 14M167 15q8 10 0 20" />
        </g>
        <g transform="translate(19 61)" stroke="#857a52" strokeWidth=".8">
          <rect width="27" height="20" rx="4" fill="#f9e5ab" />
          <path
            fill="none"
            d="M0 6h9l3-6M0 14h9l3 6M27 6h-9l-3-6M27 14h-9l-3 6M9 6v8M18 6v8"
          />
        </g>
        <path
          d="M21 96h34m9 0h19"
          stroke="#12625f"
          opacity=".73"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </g>
      <g fill="currentColor">
        <path d="M77 34q1 14 14 15-13 1-14 15-1-14-14-15 13-1 14-15M327 165q1 12 11 13-10 1-11 13-1-12-11-13 10-1 11-13" />
        <circle cx="53" cy="86" r="2.8" />
        <circle cx="364" cy="107" r="3" />
        <circle cx="136" cy="220" r="2.1" />
        <circle cx="297" cy="28" r="2.5" />
      </g>
    </svg>
  )
}
