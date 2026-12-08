export type SimMenuSnapshot = {
  inside: boolean
  deliveries: number
  freeShelf: number
  shelfCapacity: number
  freeWarehouse: number
  warehouseCapacity: number
  units: number
  shopSeconds: number
  timeScale: number
  shopOpen: boolean
}

export function simMenuSnapshotsEqual(a: SimMenuSnapshot | null, b: SimMenuSnapshot | null) {
  if (a === b) return true
  if (!a || !b) return false
  return (
    a.inside === b.inside &&
    a.deliveries === b.deliveries &&
    a.freeShelf === b.freeShelf &&
    a.shelfCapacity === b.shelfCapacity &&
    a.freeWarehouse === b.freeWarehouse &&
    a.warehouseCapacity === b.warehouseCapacity &&
    a.units === b.units &&
    a.shopSeconds === b.shopSeconds &&
    a.timeScale === b.timeScale &&
    a.shopOpen === b.shopOpen
  )
}