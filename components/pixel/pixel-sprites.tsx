import type { BusinessStage } from "@/lib/game-types"
import { cn } from "cn"

export function PixelHeroMerchant({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={cn("size-28", className)}
      shapeRendering="crispEdges"
      aria-hidden
    >
      <rect x="18" y="8" width="12" height="10" fill="#f4a261" />
      <rect x="16" y="6" width="16" height="4" fill="#264653" />
      <rect x="20" y="10" width="2" height="2" fill="#1d1d1d" />
      <rect x="26" y="10" width="2" height="2" fill="#1d1d1d" />
      <rect x="22" y="14" width="4" height="1" fill="#c1121f" />
      <rect x="14" y="18" width="20" height="14" fill="#2a9d8f" />
      <rect x="10" y="20" width="4" height="10" fill="#f4a261" />
      <rect x="34" y="20" width="4" height="10" fill="#f4a261" />
      <rect x="17" y="32" width="6" height="10" fill="#264653" />
      <rect x="25" y="32" width="6" height="10" fill="#264653" />
      <rect x="30" y="22" width="10" height="8" fill="#ffd166" stroke="#000" />
      <rect x="32" y="24" width="6" height="2" fill="#1d1d1d" />
    </svg>
  )
}

const CUSTOMER_SIDE: Array<{ skin: string; hair: string; top: string; pants: string }> = [
  { skin: "#e9c46a", hair: "#6a040f", top: "#e76f51", pants: "#264653" },
  { skin: "#f4a261", hair: "#111", top: "#2a9d8f", pants: "#1d3557" },
  { skin: "#ffddd2", hair: "#5c4033", top: "#9d4edd", pants: "#023047" },
]

export function PixelCustomer({ className, variant = 0 }: { className?: string; variant?: number }) {
  const p = CUSTOMER_SIDE[variant % CUSTOMER_SIDE.length]
  return (
    <svg viewBox="0 0 24 32" className={cn("size-10", className)} shapeRendering="crispEdges" aria-hidden>
      <rect x="7" y="2" width="10" height="4" fill={p.hair} />
      <rect x="8" y="5" width="8" height="7" fill={p.skin} />
      <rect x="10" y="8" width="2" height="2" fill="#111" />
      <rect x="14" y="8" width="2" height="2" fill="#111" />
      <rect x="11" y="11" width="2" height="1" fill="#c1121f" />
      <rect x="6" y="12" width="12" height="11" fill={p.top} stroke="#111" />
      <rect x="4" y="14" width="3" height="7" fill={p.skin} />
      <rect x="17" y="14" width="3" height="7" fill={p.skin} />
      <rect x="7" y="23" width="4" height="8" fill={p.pants} />
      <rect x="13" y="23" width="4" height="8" fill={p.pants} />
      {variant % 2 === 0 ? <rect x="16" y="16" width="5" height="6" fill="#ffd166" stroke="#111" /> : null}
    </svg>
  )
}

function StallSprite() {
  return (
    <g>
      <rect x="4" y="28" width="56" height="24" fill="#8d5524" />
      <rect x="0" y="16" width="64" height="12" fill="#e63946" />
      <rect x="0" y="16" width="64" height="3" fill="#fff" />
      <rect x="8" y="34" width="16" height="14" fill="#ffd166" stroke="#000" />
      <rect x="36" y="34" width="16" height="14" fill="#90be6d" stroke="#000" />
      <rect x="28" y="40" width="8" height="8" fill="#4a3728" />
    </g>
  )
}

function ShopSprite() {
  return (
    <g>
      <rect x="0" y="20" width="72" height="32" fill="#6c757d" />
      <rect x="6" y="10" width="60" height="10" fill="#e63946" />
      <rect x="10" y="30" width="18" height="18" fill="#4cc9f0" stroke="#000" />
      <rect x="32" y="30" width="30" height="18" fill="#ffd166" stroke="#000" />
      <rect x="40" y="36" width="14" height="10" fill="#4a3728" />
      <rect x="58" y="4" width="8" height="20" fill="#adb5bd" />
      <rect x="52" y="4" width="20" height="6" fill="#dee2e6" />
    </g>
  )
}

function BranchSprite({ x = 0 }: { x?: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <rect x="0" y="26" width="52" height="26" fill="#5a6a85" />
      <rect x="4" y="16" width="44" height="10" fill="#4cc9f0" />
      <rect x="8" y="32" width="14" height="14" fill="#ffd166" stroke="#000" />
      <rect x="30" y="32" width="14" height="14" fill="#90be6d" stroke="#000" />
      <rect x="22" y="38" width="8" height="8" fill="#222" />
    </g>
  )
}

export function PixelBusinessWorld({
  stage,
  storeCount,
  animate = true,
}: {
  stage: BusinessStage
  storeCount: number
  animate?: boolean
}) {
  const count = Math.min(Math.max(storeCount, 1), 3)

  return (
    <div className="pixel-world-stage">
      <div className="absolute inset-0 opacity-70">
        {[12, 35, 58, 80].map((left, i) => (
          <span
            key={left}
            className="absolute top-4 size-2 bg-white"
            style={{
              left: `${left}%`,
              animation: animate ? `pixel-star ${1.6 + i * 0.3}s steps(2) infinite` : undefined,
            }}
          />
        ))}
        <div
          className="absolute top-10 h-8 w-24 bg-white/90"
          style={{ animation: animate ? "pixel-cloud 22s linear infinite" : undefined }}
        />
      </div>

      <div className="absolute right-0 bottom-8 left-0 flex items-end justify-center gap-2 px-4">
        {stage === "stall" ? (
          <svg viewBox="0 0 64 52" className="h-28 w-auto drop-shadow-[4px_4px_0_#000]" shapeRendering="crispEdges">
            <StallSprite />
          </svg>
        ) : null}

        {stage === "shop" ? (
          <svg viewBox="0 0 72 52" className="h-32 w-auto drop-shadow-[4px_4px_0_#000]" shapeRendering="crispEdges">
            <ShopSprite />
          </svg>
        ) : null}

        {stage === "network" ? (
          <svg viewBox="0 0 200 52" className="h-32 w-full max-w-xl drop-shadow-[4px_4px_0_#000]" shapeRendering="crispEdges">
            <ShopSprite />
            {count >= 2 ? <BranchSprite x={78} /> : null}
            {count >= 3 ? <BranchSprite x={132} /> : null}
          </svg>
        ) : null}
      </div>

      {animate ? (
        <div className="absolute bottom-10 left-[12%] flex gap-6">
          <div style={{ animation: "pixel-walk 1s steps(2) infinite" }}>
            <PixelCustomer variant={0} />
          </div>
          <div className="delay-150" style={{ animation: "pixel-walk 1.1s steps(2) infinite reverse" }}>
            <PixelCustomer variant={1} />
          </div>
          <div style={{ animation: "pixel-walk 1.05s steps(2) infinite", marginLeft: 24 }}>
            <PixelCustomer variant={2} />
          </div>
        </div>
      ) : null}
    </div>
  )
}