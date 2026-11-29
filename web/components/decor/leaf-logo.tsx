export function LeafLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true" fill="none">
      <circle cx="20" cy="20" r="19" fill="#3f6b3a" />
      <path d="M20 33V19" stroke="#f6f0e1" strokeWidth="2" strokeLinecap="round" />
      <path d="M20 21c-1-6-6-9-11-9 0 6 4 10 11 9Z" fill="#f6f0e1" />
      <path d="M20 17c1-6 6-9 11-9 0 6-4 10-11 9Z" fill="#f0b73d" />
    </svg>
  )
}
