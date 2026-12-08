"use client"

import { useEffect, useState, type ReactNode } from "react"

import { cn } from "cn"

export function useWideLayout(minWidthPx = 769) {
  const [wide, setWide] = useState(true)
  useEffect(() => {
    const mq = window.matchMedia(`(min-width: ${minWidthPx}px)`)
    const apply = () => setWide(mq.matches)
    apply()
    mq.addEventListener("change", apply)
    return () => mq.removeEventListener("change", apply)
  }, [minWidthPx])
  return wide
}

export function SimCollapsibleHead({
  title,
  clock,
  trailing,
  showBanner,
  stats,
  timeControls,
  className,
}: {
  title: string
  clock: string
  trailing?: ReactNode
  showBanner?: boolean
  stats: ReactNode
  timeControls: ReactNode
  className?: string
}) {
  const wide = useWideLayout()

  if (wide) {
    return (
      <header className={cn("sim-toolbar", className)}>
        <span className="sim-floor-head-title">{title}</span>
        {trailing}
        {stats}
        {timeControls}
      </header>
    )
  }

  return (
    <header className={cn("sim-toolbar sim-toolbar--compact", className)}>
      <div className="sim-head-compact">
        <span className="sim-floor-head-title">{title}</span>
        <div className="sim-head-compact-actions">
          <span className="sim-head-clock-pill" aria-hidden>
            {clock}
          </span>
          {trailing}
        </div>
      </div>
    </header>
  )
}