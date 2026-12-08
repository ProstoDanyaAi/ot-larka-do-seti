"use client"

import { cn } from "cn"

/** Крупная «мебель» зала в духе Pixel Mall (ларёк/магазин). */
export function ShopFurnitureCash({ active, iconOnly }: { active?: boolean; iconOnly?: boolean }) {
  return (
    <div
      className={cn("sim-furniture sim-furniture-cash", active && "sim-furniture-active", iconOnly && "sim-furniture-icon-only")}
      aria-hidden
    >
      <svg viewBox="0 0 64 48" className="sim-furniture-svg" shapeRendering="crispEdges">
        <rect x="2" y="8" width="60" height="36" fill="#7a7a7a" stroke="#111" strokeWidth="2" />
        <rect x="6" y="12" width="52" height="16" fill="#222" />
        <rect x="10" y="15" width="10" height="8" fill="#4ade80" className="sim-cash-glow" />
        <rect x="24" y="30" width="6" height="6" fill="#ffd166" />
        <rect x="34" y="30" width="6" height="6" fill="#ffd166" />
        <rect x="44" y="30" width="6" height="6" fill="#ffd166" />
        <rect x="40" y="4" width="18" height="12" fill="#fefae0" stroke="#111" />
      </svg>
      {!iconOnly ? <span>Касса</span> : null}
    </div>
  )
}

export function ShopFurnitureLedger({ active, iconOnly }: { active?: boolean; iconOnly?: boolean }) {
  return (
    <div
      className={cn(
        "sim-furniture sim-furniture-ledger",
        active && "sim-furniture-active",
        iconOnly && "sim-furniture-icon-only",
      )}
      aria-hidden
    >
      <svg viewBox="0 0 48 48" className="sim-furniture-svg" shapeRendering="crispEdges">
        <rect x="8" y="6" width="32" height="38" fill="#fef3c7" stroke="#111" strokeWidth="2" />
        <rect x="12" y="12" width="24" height="3" fill="#64748b" />
        <rect x="12" y="18" width="20" height="2" fill="#64748b" />
        <rect x="12" y="23" width="22" height="2" fill="#64748b" className="sim-ledger-tick" />
        <rect x="28" y="2" width="10" height="10" fill="#f472b6" />
      </svg>
      {!iconOnly ? <span>Чеки</span> : null}
    </div>
  )
}

export function ShopFurnitureShelfBanner() {
  return (
    <div className="sim-shelf-banner" aria-hidden>
      <span>ТОРГОВЫЙ РЯД</span>
    </div>
  )
}