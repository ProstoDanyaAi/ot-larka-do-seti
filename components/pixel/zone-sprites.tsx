"use client"

import type { ReactNode } from "react"
import { cn } from "cn"

export type ShopZone =
  | "street"
  | "door"
  | "exit"
  | "cash"
  | "ledger"
  | "shelves"
  | "warehouse"
  | "office"
  | "bot"

const LABELS: Record<ShopZone, string> = {
  street: "На улицу",
  door: "Дверь",
  exit: "Выход",
  cash: "Касса",
  ledger: "Чеки",
  shelves: "Полки",
  warehouse: "Склад",
  office: "Офис",
  bot: "Бот",
}

export function ZoneSprite({
  zone,
  className,
  active = false,
  compact = false,
}: {
  zone: ShopZone
  className?: string
  active?: boolean
  /** Только иконка, без подписи (мобильный склад и др.) */
  compact?: boolean
}) {
  return (
    <div
      className={cn(
        "sim-zone-sprite",
        active && "sim-zone-sprite-active",
        compact && "sim-zone-sprite-compact",
        `sim-zone-${zone}`,
        className,
      )}
      style={{ imageRendering: "pixelated" }}
      aria-hidden
    >
      <svg viewBox="0 0 32 32" className="sim-zone-svg" shapeRendering="crispEdges">
        {ZONE_ART[zone]}
      </svg>
      {!compact ? <span className="sim-zone-label">{LABELS[zone]}</span> : null}
    </div>
  )
}

const ZONE_ART: Record<ShopZone, ReactNode> = {
  street: (
    <>
      <rect x="2" y="8" width="28" height="16" fill="#64748b" stroke="#111" />
      <rect x="4" y="10" width="10" height="8" fill="#94a3b8" />
      <rect x="18" y="12" width="10" height="6" fill="#cbd5e1" className="zone-street-sign" />
      <rect x="20" y="14" width="6" height="2" fill="#22c55e" />
      <rect x="8" y="22" width="16" height="4" fill="#334155" />
    </>
  ),
  door: (
    <>
      <rect x="6" y="4" width="20" height="26" fill="#78350f" stroke="#111" />
      <rect x="9" y="7" width="8" height="20" fill="#a16207" className="zone-door-panel" />
      <rect x="18" y="16" width="3" height="3" fill="#ffd166" />
      <rect x="4" y="28" width="24" height="2" fill="#444" />
    </>
  ),
  exit: (
    <>
      <rect x="6" y="6" width="20" height="22" fill="#475569" stroke="#111" />
      <rect x="10" y="10" width="12" height="14" fill="#94a3b8" className="zone-exit-glass" />
      <polygon points="20,16 24,16 22,20" fill="#22c55e" />
      <rect x="8" y="26" width="16" height="3" fill="#1e293b" />
    </>
  ),
  cash: (
    <>
      <rect x="5" y="12" width="22" height="14" fill="#6b7280" stroke="#111" />
      <rect x="7" y="14" width="18" height="6" fill="#111" />
      <rect x="9" y="16" width="4" height="2" fill="#4ade80" className="zone-cash-led" />
      <rect x="14" y="22" width="4" height="3" fill="#ffd166" className="zone-cash-key" />
      <rect x="20" y="22" width="4" height="3" fill="#ffd166" />
      <rect x="10" y="4" width="12" height="8" fill="#f8fafc" stroke="#111" className="zone-cash-receipt" />
    </>
  ),
  ledger: (
    <>
      <rect x="8" y="5" width="16" height="22" fill="#fef3c7" stroke="#111" />
      <rect x="10" y="8" width="12" height="2" fill="#111" />
      <rect x="10" y="12" width="10" height="2" fill="#64748b" />
      <rect x="10" y="16" width="11" height="2" fill="#64748b" />
      <rect x="10" y="20" width="8" height="2" fill="#64748b" className="zone-ledger-line" />
      <rect x="20" y="3" width="6" height="8" fill="#f472b6" className="zone-ledger-clip" />
    </>
  ),
  shelves: (
    <>
      <rect x="4" y="6" width="24" height="4" fill="#92400e" stroke="#111" />
      <rect x="4" y="14" width="24" height="4" fill="#92400e" stroke="#111" />
      <rect x="6" y="3" width="5" height="5" fill="#4cc9f0" className="zone-shelf-item" />
      <rect x="13" y="2" width="5" height="6" fill="#e63946" className="zone-shelf-item zone-shelf-item-b" />
      <rect x="21" y="3" width="5" height="5" fill="#90be6d" className="zone-shelf-item zone-shelf-item-c" />
      <rect x="7" y="11" width="4" height="4" fill="#ffd166" />
      <rect x="16" y="10" width="6" height="5" fill="#f77f00" />
    </>
  ),
  warehouse: (
    <>
      <rect x="3" y="18" width="12" height="10" fill="#d97706" stroke="#111" className="zone-box-a" />
      <rect x="17" y="16" width="12" height="12" fill="#b45309" stroke="#111" className="zone-box-b" />
      <rect x="10" y="8" width="12" height="10" fill="#fbbf24" stroke="#111" className="zone-box-c" />
      <rect x="13" y="11" width="6" height="3" fill="#78350f" />
    </>
  ),
  office: (
    <>
      <rect x="4" y="10" width="24" height="16" fill="#8b5cf6" stroke="#111" />
      <rect x="6" y="12" width="20" height="10" fill="#1e1b4b" />
      <rect x="8" y="18" width="3" height="4" fill="#4ade80" className="zone-chart-bar" />
      <rect x="12" y="15" width="3" height="7" fill="#38bdf8" className="zone-chart-bar zone-chart-b" />
      <rect x="16" y="16" width="3" height="6" fill="#f472b6" className="zone-chart-bar zone-chart-c" />
      <rect x="20" y="13" width="3" height="9" fill="#fbbf24" className="zone-chart-bar zone-chart-d" />
      <rect x="10" y="4" width="12" height="6" fill="#e2e8f0" stroke="#111" />
    </>
  ),
  bot: (
    <>
      <rect x="10" y="6" width="12" height="10" fill="#94a3b8" stroke="#111" />
      <rect x="8" y="16" width="16" height="12" fill="#64748b" stroke="#111" />
      <rect x="12" y="9" width="3" height="3" fill="#22d3ee" className="zone-bot-eye" />
      <rect x="17" y="9" width="3" height="3" fill="#22d3ee" className="zone-bot-eye" />
      <rect x="11" y="19" width="10" height="4" fill="#0f172a" />
      <rect x="6" y="18" width="3" height="8" fill="#475569" />
      <rect x="23" y="18" width="3" height="8" fill="#475569" className="zone-bot-arm" />
    </>
  ),
}