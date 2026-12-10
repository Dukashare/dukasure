// Hand-drawn doodle SVG components using existing brand colors.
// All use thin, slightly imperfect strokes for a natural hand-drawn feel.

const STROKE = 'currentColor'
const SW = 1.5

export function DoodleSparkle({ className = '', size = 24 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M12 2 L13.2 9.5 L20 10.5 L13.2 11.5 L12 19 L10.8 11.5 L4 10.5 L10.8 9.5 Z" stroke={STROKE} strokeWidth={SW} strokeLinejoin="round" />
      <circle cx="18" cy="5" r="1" fill={STROKE} />
      <circle cx="6" cy="17" r="0.8" fill={STROKE} />
    </svg>
  )
}

export function DoodleArrow({ className = '', size = 32 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path d="M4 16 C 10 14, 18 14, 26 16" stroke={STROKE} strokeWidth={SW} strokeLinecap="round" />
      <path d="M20 10 L27 16 L20 22" stroke={STROKE} strokeWidth={SW} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function DoodleUnderline({ className = '', width = 120 }: { className?: string; width?: number }) {
  return (
    <svg width={width} height={8} viewBox={`0 0 ${width} 8`} fill="none" className={className} aria-hidden="true">
      <path d={`M2 4 Q ${width / 4} 1, ${width / 2} 4 T ${width - 2} 4`} stroke={STROKE} strokeWidth={SW} strokeLinecap="round" />
    </svg>
  )
}

export function DoodleCircle({ className = '', size = 40 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <ellipse cx="20" cy="20" rx="16" ry="15" stroke={STROKE} strokeWidth={SW} strokeLinecap="round" strokeDasharray="2 1" />
    </svg>
  )
}

export function DoodleShoppingBag({ className = '', size = 48 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path d="M12 16 L10 42 L38 42 L36 16 Z" stroke={STROKE} strokeWidth={SW} strokeLinejoin="round" />
      <path d="M18 16 C 18 10, 20 6, 24 6 C 28 6, 30 10, 30 16" stroke={STROKE} strokeWidth={SW} strokeLinecap="round" />
      <path d="M16 24 L32 24" stroke={STROKE} strokeWidth={1} strokeLinecap="round" strokeDasharray="3 2" />
    </svg>
  )
}

export function DoodlePackage({ className = '', size = 48 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path d="M8 16 L24 8 L40 16 L40 36 L24 44 L8 36 Z" stroke={STROKE} strokeWidth={SW} strokeLinejoin="round" />
      <path d="M24 8 L24 44" stroke={STROKE} strokeWidth={SW} />
      <path d="M8 16 L24 24 L40 16" stroke={STROKE} strokeWidth={SW} />
    </svg>
  )
}

export function DoodleShield({ className = '', size = 48 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path d="M24 4 L40 10 L40 24 C 40 34, 32 40, 24 44 C 16 40, 8 34, 8 24 L8 10 Z" stroke={STROKE} strokeWidth={SW} strokeLinejoin="round" />
      <path d="M17 24 L22 29 L31 19" stroke={STROKE} strokeWidth={SW} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function DoodleHeart({ className = '', size = 32 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path d="M16 28 C 4 18, 2 10, 8 6 C 12 4, 16 8, 16 12 C 16 8, 20 4, 24 6 C 30 10, 28 18, 16 28 Z" stroke={STROKE} strokeWidth={SW} strokeLinejoin="round" />
    </svg>
  )
}

export function DoodleCheck({ className = '', size = 32 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <circle cx="16" cy="16" r="13" stroke={STROKE} strokeWidth={SW} />
      <path d="M10 16 L14 20 L22 12" stroke={STROKE} strokeWidth={SW} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function DoodleDelivery({ className = '', size = 48 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="20" width="24" height="16" rx="2" stroke={STROKE} strokeWidth={SW} />
      <path d="M28 24 L40 24 L44 30 L44 36 L28 36 Z" stroke={STROKE} strokeWidth={SW} strokeLinejoin="round" />
      <circle cx="12" cy="38" r="3" stroke={STROKE} strokeWidth={SW} />
      <circle cx="36" cy="38" r="3" stroke={STROKE} strokeWidth={SW} />
      <path d="M8 20 L8 14 L16 14" stroke={STROKE} strokeWidth={SW} strokeLinecap="round" />
    </svg>
  )
}

export function DoodleEmptyCart({ className = '', size = 80 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
      <path d="M16 20 L20 60 L60 60 L64 20 Z" stroke={STROKE} strokeWidth={SW} strokeLinejoin="round" />
      <path d="M28 20 C 28 12, 32 8, 40 8 C 48 8, 52 12, 52 20" stroke={STROKE} strokeWidth={SW} strokeLinecap="round" />
      <path d="M30 36 L50 36" stroke={STROKE} strokeWidth={1} strokeLinecap="round" strokeDasharray="4 3" />
      <circle cx="40" cy="48" r="2" fill={STROKE} />
    </svg>
  )
}

export function DoodleSearch({ className = '', size = 48 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <circle cx="20" cy="20" r="12" stroke={STROKE} strokeWidth={SW} />
      <path d="M29 29 L40 40" stroke={STROKE} strokeWidth={SW} strokeLinecap="round" />
      <path d="M14 20 L26 20" stroke={STROKE} strokeWidth={1} strokeLinecap="round" strokeDasharray="2 2" />
    </svg>
  )
}

export function DoodleNotification({ className = '', size = 32 }: { className?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path d="M16 4 C 10 4, 6 8, 6 14 L6 22 L4 26 L28 26 L26 22 L26 14 C 26 8, 22 4, 16 4 Z" stroke={STROKE} strokeWidth={SW} strokeLinejoin="round" />
      <path d="M13 26 C 13 29, 15 30, 16 30 C 17 30, 19 29, 19 26" stroke={STROKE} strokeWidth={SW} strokeLinecap="round" />
      <circle cx="24" cy="8" r="3" fill={STROKE} />
    </svg>
  )
}