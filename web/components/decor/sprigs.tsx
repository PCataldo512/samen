/** Hand-drawn style ornaments. All decorative (aria-hidden). */
export function Sprig({ className, color = '#3f6b3a' }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 80 120" className={className} aria-hidden="true" fill="none">
      <path d="M40 118C38 90 42 60 40 8" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
      {[
        [40, 90, -1], [40, 72, 1], [40, 54, -1], [40, 36, 1], [40, 20, -1],
      ].map(([x, y, d], i) => (
        <path
          key={i}
          d={`M${x} ${y}c${d * -4}-14 ${d * -22}-16 ${d * -30}-14 ${d * 2} 12 ${d * 14} 20 ${d * 30} 14Z`}
          fill={color}
          opacity={0.85 - i * 0.07}
        />
      ))}
    </svg>
  )
}

export function SeedPacket({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 150" className={className} aria-hidden="true" fill="none">
      <path d="M14 18l8-8 8 8 8-8 8 8 8-8 8 8 8-8 8 8 8-8 8 8 8-8 8 8v122H14Z" fill="#fffbf0" stroke="#5b4332" strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="26" y="34" width="68" height="52" rx="8" fill="#e6ebd2" stroke="#5b4332" strokeWidth="2" />
      <path d="M60 80V52" stroke="#3f6b3a" strokeWidth="3" strokeLinecap="round" />
      <path d="M60 58c-2-10-12-14-20-12 1 10 9 15 20 12Z" fill="#3f6b3a" />
      <path d="M60 52c2-10 12-14 20-12-1 10-9 15-20 12Z" fill="#8fae7e" />
      <circle cx="60" cy="108" r="3" fill="#c0452b" />
      <path d="M36 122h48M44 132h32" stroke="#5b4332" strokeWidth="2.5" strokeLinecap="round" opacity="0.6" />
    </svg>
  )
}

export function SunDot({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <g stroke="#f0b73d" strokeWidth="4" strokeLinecap="round">
        {Array.from({ length: 12 }).map((_, i) => (
          <line key={i} x1="50" y1="8" x2="50" y2="20" transform={`rotate(${i * 30} 50 50)`} />
        ))}
      </g>
      <circle cx="50" cy="50" r="22" fill="#f0b73d" />
    </svg>
  )
}

export function Divider({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 16" className={className} aria-hidden="true" fill="none">
      <path d="M4 8h96M140 8h96" stroke="#c9b88f" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="1 5" />
      <path d="M120 12V6" stroke="#3f6b3a" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M120 8c-1-4-5-5-8-4 0 4 3 5 8 4ZM120 8c1-4 5-5 8-4 0 4-3 5-8 4Z" fill="#3f6b3a" />
    </svg>
  )
}
