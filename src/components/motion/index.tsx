import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

export function FloatingDoodle({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return <div className={`animate-float ${className}`} style={{ animationDelay: `${delay}ms` }}>{children}</div>
}

export function RevealOnScroll({ children, className = '' }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisible(true); obs.disconnect() } }, { threshold: 0.15 })
    obs.observe(el)
    return () => obs.disconnect()
  }, [])
  return <div ref={ref} className={`${visible ? 'animate-fade-in-up' : 'opacity-0'} ${className}`}>{children}</div>
}

export function StaggerContainer({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={className}>{children}</div>
}

export function AnimatedCounter({ value, duration = 1200 }: { value: number; duration?: number }) {
  const [display, setDisplay] = useState(0)
  useEffect(() => {
    let start = 0
    const step = (ts: number) => {
      if (!start) start = ts
      const progress = Math.min((ts - start) / duration, 1)
      setDisplay(Math.floor(progress * value))
      if (progress < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }, [value, duration])
  return <span>{display}</span>
}

export function SuccessAnimation({ show, children }: { show: boolean; children: ReactNode }) {
  if (!show) return null
  return <div className="animate-fade-in-up">{children}</div>
}

export function AnimatedUnderline({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span className={`relative inline-block ${className}`}><span className="relative z-10">{children}</span><span className="absolute left-0 bottom-0 w-full h-1 bg-accent animate-draw-underline origin-left" /></span>
}

export function DrawnArrow({ className = '' }: { className?: string }) {
  return <svg className={`${className} animate-doodle-reveal`} width="48" height="24" viewBox="0 0 48 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M2 12h40M34 4l8 8-8 8"/></svg>
}
