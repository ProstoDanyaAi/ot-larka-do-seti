import type { GameState } from "@/lib/game-types"

export const SHELF_CAPACITY = 120
export const WAREHOUSE_CAPACITY = 200

export function storeSimStats(state: GameState, storeId: number) {
  const units = state.inventory
    .filter((r) => r.storeId === storeId)
    .reduce((sum, r) => sum + r.quantity, 0)

  const onShelves = Math.min(units, SHELF_CAPACITY)
  const inWarehouse = Math.max(0, units - SHELF_CAPACITY)

  const deliveries = state.operations.filter(
    (op) => op.storeId === storeId && (op.type === "purchase" || op.type === "auto_purchase"),
  ).length

  return {
    units,
    deliveries,
    onShelves,
    freeShelf: SHELF_CAPACITY - onShelves,
    inWarehouse,
    freeWarehouse: WAREHOUSE_CAPACITY - inWarehouse,
    shelfCapacity: SHELF_CAPACITY,
    warehouseCapacity: WAREHOUSE_CAPACITY,
  }
}