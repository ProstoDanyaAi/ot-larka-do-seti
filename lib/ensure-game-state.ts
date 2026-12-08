import type { BusinessStage, GameState, ShopSystems } from "@/lib/game-types"
import { DAILY_EXPENSES } from "@/lib/shop-catalog"

export function defaultShopSystems(stage: BusinessStage = "stall"): ShopSystems {
  const economics = DAILY_EXPENSES[stage]
  return {
    licenses: [],
    employees: [],
    fixtures: [],
    interior: { wallStyle: "mint", floorStyle: "tile", doorOpen: true },
    economics: {
      rentPerDay: economics.rent,
      powerPerDay: economics.power,
      employeeWagesPerDay: 0,
    },
  }
}

/** Нормализует ответ API и старый стейт без поля shop. */
export function ensureGameState(input: unknown): GameState {
  if (!input || typeof input !== "object") {
    throw new Error("Некорректное состояние игры")
  }

  const wrapped = input as { ok?: boolean; state?: unknown }
  if (wrapped.state && typeof wrapped.state === "object") {
    return ensureGameState(wrapped.state)
  }

  const state = input as GameState
  if (!state.meta || !Array.isArray(state.stores) || !Array.isArray(state.products)) {
    throw new Error("Некорректное состояние игры")
  }

  if (state.shop) return state

  return {
    ...state,
    shop: defaultShopSystems(state.meta.businessStage),
  }
}