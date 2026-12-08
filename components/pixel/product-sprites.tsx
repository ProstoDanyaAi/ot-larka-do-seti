"use client"

import type { ProductSku } from "@/lib/product-catalog"
import { cn } from "cn"

function PixelSprite({ children, className, pulse }: { children: React.ReactNode; className?: string; pulse?: boolean }) {
  return (
    <div
      className={cn("relative inline-flex", pulse && "animate-[pixel-bob_0.9s_steps(2)_infinite]", className)}
      style={{ imageRendering: "pixelated" }}
    >
      {children}
    </div>
  )
}

export function ProductSprite({
  sku,
  className,
  pulse = false,
}: {
  sku: ProductSku
  className?: string
  pulse?: boolean
}) {
  const svg = PRODUCT_SVGS[sku]
  return (
    <PixelSprite className={className} pulse={pulse}>
      <svg viewBox="0 0 32 32" className="size-12 drop-shadow-[2px_2px_0_#000]" shapeRendering="crispEdges" aria-hidden>
        {svg}
      </svg>
    </PixelSprite>
  )
}

const PRODUCT_SVGS: Record<ProductSku, React.ReactNode> = {
  "milk-1": (
    <>
      <rect x="10" y="6" width="12" height="22" fill="#f8f9fa" stroke="#111" />
      <rect x="10" y="6" width="12" height="6" fill="#4cc9f0" />
      <rect x="13" y="14" width="6" height="8" fill="#2563eb" />
    </>
  ),
  "bread-r": (
    <>
      <rect x="6" y="14" width="20" height="12" rx="0" fill="#c58c5c" stroke="#111" />
      <rect x="8" y="10" width="16" height="8" fill="#a97142" stroke="#111" />
      <rect x="10" y="16" width="3" height="3" fill="#7a4f2a" />
      <rect x="16" y="18" width="3" height="3" fill="#7a4f2a" />
    </>
  ),
  "water-05": (
    <>
      <rect x="12" y="8" width="8" height="20" fill="#90e0ef" stroke="#111" />
      <rect x="12" y="8" width="8" height="4" fill="#48cae4" />
      <rect x="14" y="12" width="4" height="10" fill="#caf0f8" opacity="0.8" />
    </>
  ),
  "apple-k": (
    <>
      <rect x="12" y="8" width="2" height="4" fill="#3d5a20" />
      <rect x="10" y="12" width="12" height="12" fill="#e63946" stroke="#111" />
      <rect x="14" y="14" width="2" height="2" fill="#ffccd5" />
    </>
  ),
  "chips-s": (
    <>
      <rect x="8" y="10" width="16" height="18" fill="#ffd166" stroke="#111" />
      <rect x="10" y="14" width="12" height="3" fill="#e85d04" />
      <rect x="10" y="19" width="12" height="2" fill="#e85d04" />
      <rect x="11" y="23" width="10" height="2" fill="#e85d04" />
    </>
  ),
  "coffee-i": (
    <>
      <rect x="9" y="12" width="14" height="16" fill="#6f4e37" stroke="#111" />
      <rect x="11" y="8" width="10" height="6" fill="#3d2b1f" />
      <rect x="12" y="16" width="8" height="2" fill="#d4a373" />
    </>
  ),
  "juice-1": (
    <>
      <rect x="11" y="8" width="10" height="20" fill="#f77f00" stroke="#111" />
      <rect x="11" y="8" width="10" height="5" fill="#ffd166" />
      <rect x="13" y="14" width="6" height="8" fill="#fff3bf" />
    </>
  ),
  "yogurt-n": (
    <>
      <rect x="11" y="12" width="10" height="14" fill="#fff" stroke="#111" />
      <rect x="11" y="12" width="10" height="5" fill="#9d4edd" />
      <rect x="13" y="19" width="6" height="4" fill="#e0aaff" />
    </>
  ),
}