import { FRIDGE_CATEGORIES, LICENSE_BY_SKU } from "@/lib/shop-catalog"
import { defaultShopSystems } from "@/lib/ensure-game-state"
import type { GameState } from "@/lib/game-types"

function shopOf(state: GameState) {
  return state.shop ?? defaultShopSystems(state.meta.businessStage)
}

export function hasStoreLicense(state: GameState, storeId: number, productId: number) {
  const product = state.products.find((p) => p.id === productId)
  if (!product) return false
  if (!(product.sku in LICENSE_BY_SKU)) return true
  return shopOf(state).licenses.some((l) => l.storeId === storeId && l.productId === productId)
}

export function licenseOffer(state: GameState, productId: number) {
  const product = state.products.find((p) => p.id === productId)
  if (!product) return null
  const rule = LICENSE_BY_SKU[product.sku]
  if (!rule) return null
  return { ...rule, productId, productName: product.name, sku: product.sku }
}

export function productUsesFridge(category: string) {
  return FRIDGE_CATEGORIES.has(category)
}

export function countCashiers(state: GameState, storeId: number) {
  return shopOf(state).employees.filter((e) => e.storeId === storeId && e.role === "cashier").length
}

export function countStockers(state: GameState, storeId: number) {
  return shopOf(state).employees.filter((e) => e.storeId === storeId && e.role === "stocker").length
}