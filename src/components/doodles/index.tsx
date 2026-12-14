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
export function DoodleLock({ className = '', size = 32 }: { className?: string; size?: number }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20v-4a12 12 0 0 1 24 0v4"/><rect x="8" y="20" width="32" height="22" rx="3"/><circle cx="24" cy="31" r="3"/></svg>
}

export function DoodleStar({ className = '', size = 32 }: { className?: string; size?: number }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M24 6l6 12 14 2-10 10 2 14-12-6-12 6 2-14L4 20l14-2z"/></svg>
}

export function DoodleBasket({ className = '', size = 48 }: { className?: string; size?: number }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 24h48l-6 32H14z"/><path d="M20 24l6-16M44 24l-6-16"/></svg>
}

export function DoodlePriceTag({ className = '', size = 32 }: { className?: string; size?: number }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20l20-16h20v20L24 44z"/><circle cx="36" cy="12" r="2"/></svg>
}

export function DoodleReceipt({ className = '', size = 40 }: { className?: string; size?: number }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 48 64" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 2h36v56l-6-4-6 4-6-4-6 4-6-4-6 4z"/><line x1="12" y1="14" x2="36" y2="14"/><line x1="12" y1="24" x2="36" y2="24"/><line x1="12" y1="34" x2="30" y2="34"/></svg>
}

export function DoodleCard({ className = '', size = 40 }: { className?: string; size?: number }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 64 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="8" width="56" height="32" rx="4"/><line x1="4" y1="18" x2="60" y2="18"/><line x1="10" y1="28" x2="26" y2="28"/></svg>
}

export function DoodleCoin({ className = '', size = 32 }: { className?: string; size?: number }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="24" cy="24" r="18"/><path d="M24 12v24M18 18h12M18 30h12"/></svg>
}

export function DoodleStorefront({ className = '', size = 56 }: { className?: string; size?: number }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 16h56l-4 12H8z"/><path d="M8 28v28h48V28"/><path d="M24 56V36h16v20"/><path d="M4 16l8-12h40l8 12"/></svg>
}

export function DoodlePin({ className = '', size = 32 }: { className?: string; size?: number }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M24 4l-8 16h16z"/><path d="M24 20v24"/></svg>
}

export function DoodleTruck({ className = '', size = 56 }: { className?: string; size?: number }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 64 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="12" width="32" height="24" rx="2"/><path d="M36 20h16l8 8v8H36z"/><circle cx="16" cy="40" r="4"/><circle cx="48" cy="40" r="4"/></svg>
}

export function DoodleConfetti({ className = '', size = 64 }: { className?: string; size?: number }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 12l4 8M32 8l-2 10M52 16l-6 6M16 40l6-4M44 44l-4-8M24 56l2-8"/></svg>
}

export function DoodlePointer({ className = '', size = 32 }: { className?: string; size?: number }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 4l24 20-10 2-6 18z"/></svg>
}

export function DoodleScribble({ className = '', width = 120 }: { className?: string; width?: number }) {
  return <svg className={className} width={width} height={12} viewBox={`0 0 ${width} 12`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d={`M2 6q${width/8} -4 ${width/4} 0t${width/4} 0t${width/4} 0t${width/4} 0`}/></svg>
}

export function DoodleHand({ className = '', size = 40 }: { className?: string; size?: number }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 20V8M24 20V4M32 20V8M40 24v-4M8 24h36v16a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z"/></svg>
}

export type DoodleKind = number

export const DOODLE_ASSET_IDS = Array.from({ length: 100 }, (_, index) => `duka-doodle-${String(index + 1).padStart(3, '0')}`)
export const DOODLE_ASSET_COUNT = DOODLE_ASSET_IDS.length

/**
 * Single reusable 100-variant doodle set. Variants use original brand colors
 * and keep decorative SVG output compact and decorative.
 */
export function DoodleAsset({
  kind = 1,
  className = '',
  size = 32,
}: {
  kind?: DoodleKind
  className?: string
  size?: number
}) {
  const variant = ((kind - 1) % 100 + 100) % 100
  const cx = 24
  const cy = 24
  const radius = 6 + (variant % 12)
  const angle = (variant * 137) % 360
  const x = cx + Math.cos((angle * Math.PI) / 180) * radius
  const y = cy + Math.sin((angle * Math.PI) / 180) * radius
  const family = variant % 12
  const common = {
    className,
    width: size,
    height: size,
    viewBox: '0 0 48 48',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  }

  if (family === 0) {
    return <svg {...common}><circle cx={x} cy={y} r={2 + (variant % 3)} /><path d={`M24 6l${2 + variant % 4} 12 12 ${2 + variant % 5}-14 4z`} /></svg>
  }
  if (family === 1) {
    return <svg {...common}><path d="M6 24c8-12 28-12 36 0-8 12-28 12-36 0Z" /><path d={`M12 ${12 + variant % 8}l24 12`} /></svg>
  }
  if (family === 2) {
    return <svg {...common}><path d="M8 34h32M12 34l4-20h16l4 20" /><circle cx="18" cy="38" r="3" /><circle cx="30" cy="38" r="3" /></svg>
  }
  if (family === 3) {
    return <svg {...common}><rect x="8" y="10" width="32" height="28" rx="3" /><path d="M8 18h32M16 24h16M16 30h10" /></svg>
  }
  if (family === 4) {
    return <svg {...common}><path d="M24 42V6M24 6l-10 12M24 6l10 12" /><path d={`M${10 + variant % 4} 32h28`} /></svg>
  }
  if (family === 5) {
    return <svg {...common}><path d="M24 5l16 7v10c0 10-7 17-16 21C15 39 8 32 8 22V12z" /><path d="M16 24l5 5 11-12" /></svg>
  }
  if (family === 6) {
    return <svg {...common}><path d="M9 38V16h30v22M15 16v-6h18v6" /><path d="M18 38V26h12v12" /></svg>
  }
  if (family === 7) {
    return <svg {...common}><circle cx="24" cy="24" r="17" /><path d="M24 12v24M18 18h12M18 30h12" /></svg>
  }
  if (family === 8) {
    return <svg {...common}><path d="M24 40C12 31 7 23 10 16c3-6 11-5 14 2 3-7 11-8 14-2 3 7-2 15-14 24Z" /></svg>
  }
  if (family === 9) {
    return <svg {...common}><circle cx={x} cy={y} r="8" /><circle cx={48 - x} cy={48 - y} r="3" /><path d="M8 38c10-8 22-8 32 0" /></svg>
  }
  if (family === 10) {
    return <svg {...common}><path d="M8 18h32l-4 22H12z" /><path d="M18 18c0-7 2-10 6-10s6 3 6 10" /><path d="M12 24h24" /></svg>
  }
  return <svg {...common}><path d="M6 24h36M34 16l8 8-8 8" /><path d={`M12 ${10 + variant % 8}l8-4`} /></svg>
}
