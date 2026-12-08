import type { BusinessStage } from "@/lib/game-types"

/** Категории, которые выставляются в холодильнике. */
export const FRIDGE_CATEGORIES = new Set(["Молочные", "Напитки"])

export const LICENSE_BY_SKU: Record<string, { cost: number; minStage: BusinessStage }> = {
  "coffee-i": { cost: 1500, minStage: "stall" },
  "chips-s": { cost: 900, minStage: "stall" },
  "juice-1": { cost: 700, minStage: "stall" },
}

export const FIXTURE_DEFAULTS = {
  shelfSlots: 15,
  fridgeSlots: 4,
} as const

export type EmployeeRole = "cashier" | "stocker"

export const EMPLOYEE_DEF: Record<
  EmployeeRole,
  { title: string; dailyWage: number; hireCost: number; description: string }
> = {
  cashier: {
    title: "Кассир",
    dailyWage: 380,
    hireCost: 0,
    description: "Быстрее обслуживает очередь на кассе",
  },
  stocker: {
    title: "Грузчик",
    dailyWage: 320,
    hireCost: 0,
    description: "В конце дня пополняет полки с закупками",
  },
}

export const DAILY_EXPENSES: Record<BusinessStage, { rent: number; power: number }> = {
  stall: { rent: 220, power: 85 },
  shop: { rent: 480, power: 160 },
  network: { rent: 620, power: 210 },
}

export const INTERIOR_WALLS = ["mint", "cream", "brick", "lavender"] as const
export const INTERIOR_FLOORS = ["tile", "wood", "linoleum"] as const

export type WallStyle = (typeof INTERIOR_WALLS)[number]
export type FloorStyle = (typeof INTERIOR_FLOORS)[number]

export function skuNeedsLicense(sku: string) {
  return sku in LICENSE_BY_SKU
}