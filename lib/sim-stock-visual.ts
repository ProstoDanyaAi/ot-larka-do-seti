import type { GameState } from "@/lib/game-types"
import { skuFromProduct } from "@/lib/product-catalog"
import { hasStoreLicense } from "@/lib/shop-systems"

/** Ёмкость полки для одного SKU (визуально N/50). */
export const SHELF_SLOTS_PER_SKU = 50
export const WAREHOUSE_SLOTS_PER_SKU = 50
export const SHELF_CELL_COUNT = 15

export type ProductStockVisual = {
  productId: number
  name: string
  sku: NonNullable<ReturnType<typeof skuFromProduct>>
  quantity: number
  onShelf: number
  inWarehouse: number
  shelfFilledSections: number
  shelfMaxSections: number
  warehouseFilledSections: number
  warehouseMaxSections: number
  shelfLabel: string
  warehouseLabel: string
  shelfCellIndexes: number[]
}

function sectionsForQty(qty: number, perSkuCap: number, maxSections: number) {
  if (qty <= 0) return 0
  const ratio = Math.min(1, qty / perSkuCap)
  return Math.max(1, Math.round(ratio * maxSections))
}

export function buildStockVisuals(state: GameState, storeId: number): ProductStockVisual[] {
  const rows = state.products
    .map((p) => {
      const sku = skuFromProduct(p)
      if (!sku) return null
      if (!hasStoreLicense(state, storeId, p.id)) return null
      const inv = state.inventory.find((i) => i.storeId === storeId && i.productId === p.id)
      const quantity = inv?.quantity ?? 0
      const onShelf = Math.min(quantity, SHELF_SLOTS_PER_SKU)
      const inWarehouse = Math.max(0, quantity - SHELF_SLOTS_PER_SKU)
      const shelfFilledSections = sectionsForQty(onShelf, SHELF_SLOTS_PER_SKU, 8)
      const warehouseFilledSections = sectionsForQty(inWarehouse, WAREHOUSE_SLOTS_PER_SKU, 10)
      return {
        productId: p.id,
        name: p.name,
        sku,
        quantity,
        onShelf,
        inWarehouse,
        shelfFilledSections,
        shelfMaxSections: 8,
        warehouseFilledSections,
        warehouseMaxSections: 10,
        shelfLabel: `${onShelf}/${SHELF_SLOTS_PER_SKU}`,
        warehouseLabel: `${inWarehouse}/${WAREHOUSE_SLOTS_PER_SKU}`,
        shelfCellIndexes: [] as number[],
      }
    })
    .filter((r): r is ProductStockVisual => r != null)

  let cell = 0
  for (const row of rows) {
    const span = Math.max(1, Math.round((row.shelfFilledSections / row.shelfMaxSections) * 2))
    for (let i = 0; i < span && cell < SHELF_CELL_COUNT; i++) {
      row.shelfCellIndexes.push(cell)
      cell++
    }
  }
  return rows
}