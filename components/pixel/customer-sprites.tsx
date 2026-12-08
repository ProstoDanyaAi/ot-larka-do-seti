"use client"

import { cn } from "cn"

export type CustomerVariant = 0 | 1 | 2 | 3 | 4

const PALETTES: Array<{ skin: string; hair: string; top: string; pants: string }> = [
  { skin: "#f4a261", hair: "#264653", top: "#e76f51", pants: "#1d3557" },
  { skin: "#e9c46a", hair: "#6a040f", top: "#2a9d8f", pants: "#264653" },
  { skin: "#d4a373", hair: "#111", top: "#9d4edd", pants: "#3d405b" },
  { skin: "#ffddd2", hair: "#5c4033", top: "#457b9d", pants: "#1d3557" },
  { skin: "#cdb4db", hair: "#4a0404", top: "#f77f00", pants: "#023047" },
]

export function PixelCustomerTopDown({
  variant = 0,
  className,
  walking = true,
}: {
  variant?: CustomerVariant
  className?: string
  walking?: boolean
}) {
  const p = PALETTES[variant % PALETTES.length]
  return (
    <div
      className={cn("sim-customer-wrap", walking && "sim-customer-walk", className)}
      style={{ imageRendering: "pixelated" }}
    >
      <svg viewBox="0 0 16 16" className="sim-customer-svg" shapeRendering="crispEdges" aria-hidden>
        <rect x="5" y="2" width="6" height="4" fill={p.hair} />
        <rect x="6" y="3" width="4" height="2" fill={p.skin} />
        <rect x="4" y="6" width="8" height="5" fill={p.top} />
        <rect x="3" y="7" width="2" height="3" fill={p.skin} className="sim-customer-arm sim-customer-arm-l" />
        <rect x="11" y="7" width="2" height="3" fill={p.skin} className="sim-customer-arm sim-customer-arm-r" />
        <rect x="5" y="11" width="2" height="4" fill={p.pants} className="sim-customer-leg sim-customer-leg-l" />
        <rect x="9" y="11" width="2" height="4" fill={p.pants} className="sim-customer-leg sim-customer-leg-r" />
        {/* Сумка у части покупателей */}
        {variant % 2 === 0 ? (
          <rect x="11" y="8" width="3" height="4" fill="#ffd166" stroke="#111" />
        ) : null}
      </svg>
    </div>
  )
}