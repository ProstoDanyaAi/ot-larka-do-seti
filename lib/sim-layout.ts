import type { PlayTab } from "@/components/game2/play-screen"
import type { ShopZone } from "@/components/pixel/zone-sprites"

export const GRID_W = 16
export const GRID_H = 9

export type SimCell = { x: number; y: number }

export type SimZone = {
  id: ShopZone
  tab: PlayTab
  cells: SimCell[]
  stockFocus?: "shelf" | "warehouse"
}

export const SHELF_ROW_Y = 0
/** 15 клеток полок вдоль верхней стены. */
export function shelfCells(): SimCell[] {
  return Array.from({ length: 15 }, (_, i) => ({ x: i + 1, y: SHELF_ROW_Y }))
}

/** Склад — отдельная комната слева (4×3). */
export function warehouseCells(): SimCell[] {
  const cells: SimCell[] = []
  for (let y = 1; y <= 3; y++) for (let x = 0; x <= 3; x++) cells.push({ x, y })
  return cells
}

/** Касса 2×2. */
export function cashCells(): SimCell[] {
  return [
    { x: 12, y: 4 },
    { x: 13, y: 4 },
    { x: 12, y: 5 },
    { x: 13, y: 5 },
  ]
}

/** Чеки рядом с кассой. */
export function ledgerCells(): SimCell[] {
  return [
    { x: 14, y: 4 },
    { x: 15, y: 4 },
    { x: 14, y: 5 },
    { x: 15, y: 5 },
  ]
}

export const DOOR_CELL: SimCell = { x: 1, y: 7 }

export const SIM_ZONES: SimZone[] = [
  { id: "door", tab: "day", cells: [DOOR_CELL] },
  { id: "warehouse", tab: "stock", stockFocus: "warehouse", cells: [{ x: 0, y: 1 }] },
  { id: "cash", tab: "cash", cells: cashCells() },
  { id: "ledger", tab: "ledger", cells: ledgerCells() },
  { id: "office", tab: "staff", cells: [{ x: 14, y: 1 }] },
  { id: "bot", tab: "auto", cells: [{ x: 8, y: 7 }] },
]

export function aisleCells(): SimCell[] {
  const cells: SimCell[] = []
  for (let x = 1; x <= 15; x++) {
    cells.push({ x, y: 6 })
    cells.push({ x, y: 5 })
  }
  for (let y = 4; y <= 7; y++) cells.push({ x: 8, y })
  return cells
}

const WALKABLE = new Set(
  [...aisleCells(), ...shelfCells(), ...warehouseCells(), ...cashCells(), ...ledgerCells(), DOOR_CELL].map(
    (c) => `${c.x},${c.y}`,
  ),
)

export function isWalkable(x: number, y: number) {
  return WALKABLE.has(`${x},${y}`)
}

export function isShelfCell(x: number, y: number) {
  return y === SHELF_ROW_Y && x >= 1 && x <= 15
}

export function isWarehouseCell(x: number, y: number) {
  return x >= 0 && x <= 3 && y >= 1 && y <= 3
}

export function isCashCell(x: number, y: number) {
  return cashCells().some((c) => c.x === x && c.y === y)
}

export function zoneAt(x: number, y: number): SimZone | undefined {
  return SIM_ZONES.find((z) => z.cells.some((c) => c.x === x && c.y === y))
}

export function rectStyle(cells: SimCell[]) {
  const xs = cells.map((c) => c.x)
  const ys = cells.map((c) => c.y)
  const minX = Math.min(...xs)
  const minY = Math.min(...ys)
  const maxX = Math.max(...xs)
  const maxY = Math.max(...ys)
  const w = maxX - minX + 1
  const h = maxY - minY + 1
  return {
    left: `calc(${(minX / GRID_W) * 100}% + 1px)`,
    top: `calc(${(minY / GRID_H) * 100}% + 1px)`,
    width: `calc(${(w / GRID_W) * 100}% - 2px)`,
    height: `calc(${(h / GRID_H) * 100}% - 2px)`,
  }
}

export function cellStyle(x: number, y: number) {
  return {
    left: `calc(${(x / GRID_W) * 100}% + 1px)`,
    top: `calc(${(y / GRID_H) * 100}% + 1px)`,
    width: `calc(${100 / GRID_W}% - 2px)`,
    height: `calc(${100 / GRID_H}% - 2px)`,
  }
}

/** Хаотичный маршрут с несколькими точками между from и to. */
export function chaoticPath(from: SimCell, to: SimCell, seed: number): SimCell[] {
  const path: SimCell[] = [{ ...from }]
  let cur = { ...from }
  const detours = 1 + (seed % 3)
  const waypoints: SimCell[] = [to]

  for (let i = 0; i < detours; i++) {
    const ax = 2 + ((seed * (i + 3)) % 13)
    const ay = 5 + ((seed * (i + 5)) % 2)
    if (isWalkable(ax, ay)) waypoints.unshift({ x: ax, y: ay })
  }

  for (const wp of waypoints) {
    while (cur.x !== wp.x || cur.y !== wp.y) {
      const nx = cur.x + Math.sign(wp.x - cur.x)
      const ny = cur.y + Math.sign(wp.y - cur.y)
      const next = isWalkable(nx, cur.y) ? { x: nx, y: cur.y } : { x: cur.x, y: cur.y + Math.sign(wp.y - cur.y) }
      if (next.x === cur.x && next.y === cur.y) break
      cur = next
      const last = path[path.length - 1]
      if (!last || last.x !== cur.x || last.y !== cur.y) path.push({ ...cur })
    }
  }
  return path
}