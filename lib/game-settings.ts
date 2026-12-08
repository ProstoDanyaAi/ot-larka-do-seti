import type { GameState } from "@/lib/game-types"

export type PixelGameSettings = {
  sfx: boolean
  music: boolean
  scanlines: boolean
  reducedMotion: boolean
}

const KEY = "pixel-shop-settings"

export const DEFAULT_SETTINGS: PixelGameSettings = {
  sfx: true,
  music: false,
  scanlines: true,
  reducedMotion: false,
}

export function loadSettings(): PixelGameSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return DEFAULT_SETTINGS
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) }
  } catch {
    return DEFAULT_SETTINGS
  }
}

export function saveSettings(settings: PixelGameSettings) {
  localStorage.setItem(KEY, JSON.stringify(settings))
}

const SEED_STARTER_UNITS = 97
const SEED_START_CASH = 3500

/** Можно продолжить, если в SQLite не «пустая» новая игра. */
export function hasContinueSave(state: GameState | null | undefined): boolean {
  if (!state?.meta) return false
  const { meta, operations, stores, inventory } = state

  if (meta.savedAt) return true
  if (operations.length > 0) return true
  if (meta.currentDay > 1) return true
  if (meta.totalSalesCount > 0) return true
  if (meta.playerWithdrawn > 0) return true
  if (meta.businessStage !== "stall") return true
  if (stores.length > 1) return true

  const main = stores[0]
  if (main && Math.round(main.cashBalance) !== SEED_START_CASH) return true

  const units = inventory.reduce((sum, row) => sum + row.quantity, 0)
  if (units !== SEED_STARTER_UNITS) return true

  return false
}