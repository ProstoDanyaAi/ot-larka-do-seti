"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"

import type { PlayTab } from "@/components/game2/play-screen"
import { useRegisterMobileSimMenu } from "@/components/game2/mobile-game-menu"
import { SimCollapsibleHead, useWideLayout } from "@/components/game2/sim-collapsible-head"
import { formatShopClock, SimTimeControls } from "@/components/game2/sim-time-controls"
import { PixelCustomerTopDown, type CustomerVariant } from "@/components/pixel/customer-sprites"
import { PixelBusinessWorld } from "@/components/pixel/pixel-sprites"
import { ProductSprite } from "@/components/pixel/product-sprites"
import { ShopFurnitureCash, ShopFurnitureLedger, ShopFurnitureShelfBanner } from "@/components/pixel/shop-furniture"
import { ZoneSprite } from "@/components/pixel/zone-sprites"
import {
  DOOR_CELL,
  GRID_H,
  GRID_W,
  SIM_ZONES,
  aisleCells,
  cashCells,
  cellStyle,
  chaoticPath,
  isCashCell,
  isShelfCell,
  isWarehouseCell,
  rectStyle,
  shelfCells,
  warehouseCells,
} from "@/lib/sim-layout"
import { buildStockVisuals } from "@/lib/sim-stock-visual"
import { hasStoreLicense } from "@/lib/shop-systems"
import { storeSimStats } from "@/lib/sim-stats"
import type { GameState } from "@/lib/game-types"
import { STAGE_LABELS } from "@/lib/game-types"
import { cn } from "cn"

export type OpenTabOptions = { stockFocus?: "shelf" | "warehouse" }

type NpcPhase = "to_shelf" | "at_shelf" | "to_cash" | "at_cash" | "to_door"

type Npc = {
  id: number
  variant: CustomerVariant
  x: number
  y: number
  path: Array<{ x: number; y: number }>
  pathIndex: number
  productId: number
  phase: NpcPhase
  wait: number
  pace: number
  purchased: boolean
  nameTag: string
}

const NPC_NAMES = ["Аня", "Боря", "Вика", "Гена", "Дина", "Илья", "Кира", "Лёша", "Маша", "Петя"]

function pickProduct(state: GameState, storeId: number, seed: number): number | null {
  const pool = state.inventory.filter(
    (r) => r.storeId === storeId && r.quantity > 0 && hasStoreLicense(state, storeId, r.productId),
  )
  if (!pool.length) return null
  return pool[seed % pool.length]!.productId
}

function shelfPointForProduct(stock: ReturnType<typeof buildStockVisuals>, productId: number) {
  const row = stock.find((r) => r.productId === productId)
  const idx = row?.shelfCellIndexes[0] ?? productId % 15
  return { x: idx + 1, y: 0 }
}

export function PixelSimulator({
  state,
  storeId,
  activeTab,
  onTab,
  selectedProductId,
  onSelectProduct,
  onCustomerPurchase,
  busy,
  shopOpen,
  onShopOpenChange,
  timeScale,
  onTimeScaleChange,
  cashierCount,
}: {
  state: GameState
  activeTab: PlayTab
  onTab: (tab: PlayTab, opts?: OpenTabOptions) => void
  storeId: number
  selectedProductId: number
  onSelectProduct: (id: number) => void
  onCustomerPurchase: (productId: number) => void
  busy: boolean
  shopOpen: boolean
  onShopOpenChange: (open: boolean) => void
  timeScale: number
  onTimeScaleChange: (scale: number) => void
  cashierCount: number
}) {
  const [inside, setInside] = useState(false)
  const [zooming, setZooming] = useState(false)
  const [hero, setHero] = useState({ x: 8, y: 6 })
  const [target, setTarget] = useState<{ x: number; y: number } | null>(null)
  const [npcs, setNpcs] = useState<Npc[]>([])
  const [shopSeconds, setShopSeconds] = useState(0)
  const npcId = useRef(0)

  const stats = useMemo(() => storeSimStats(state, storeId), [state, storeId])
  const stockVisuals = useMemo(() => buildStockVisuals(state, storeId), [state, storeId])

  const wide = useWideLayout()
  const clock = formatShopClock(shopSeconds)

  const timeControls = (
    <SimTimeControls
      shopSeconds={shopSeconds}
      timeScale={timeScale}
      shopOpen={shopOpen}
      onTimeScale={onTimeScaleChange}
      onToggleShop={() => onShopOpenChange(!shopOpen)}
    />
  )

  const onToggleShop = useCallback(() => onShopOpenChange(!shopOpen), [onShopOpenChange, shopOpen])

  const simMenuSnapshot = useMemo(
    () =>
      wide
        ? null
        : {
            inside,
            deliveries: stats.deliveries,
            freeShelf: stats.freeShelf,
            shelfCapacity: stats.shelfCapacity,
            freeWarehouse: stats.freeWarehouse,
            warehouseCapacity: stats.warehouseCapacity,
            units: stats.units,
            shopSeconds,
            timeScale,
            shopOpen,
          },
    [
      wide,
      inside,
      stats.deliveries,
      stats.freeShelf,
      stats.shelfCapacity,
      stats.freeWarehouse,
      stats.warehouseCapacity,
      stats.units,
      shopSeconds,
      timeScale,
      shopOpen,
    ],
  )

  const simMenuActions = useMemo(
    () =>
      wide
        ? null
        : {
            onTimeScale: onTimeScaleChange,
            onToggleShop,
          },
    [wide, onTimeScaleChange, onToggleShop],
  )

  useRegisterMobileSimMenu(simMenuSnapshot, simMenuActions)

  const shelfByCell = useMemo(() => {
    const map = new Map<number, (typeof stockVisuals)[number]>()
    for (const row of stockVisuals) {
      for (const idx of row.shelfCellIndexes) map.set(idx, row)
    }
    return map
  }, [stockVisuals])

  const topStats = (
    <div className="sim-top-stats">
      <SideStat title="Поставки" value={String(stats.deliveries)} hint="закупок" />
      <SideStat title="Полки" value={String(stats.freeShelf)} hint={`/${stats.shelfCapacity}`} />
      <SideStat title="Склад" value={String(stats.freeWarehouse)} hint={`/${stats.warehouseCapacity}`} />
      <SideStat title="В точке" value={String(stats.units)} hint="шт." />
    </div>
  )

  useEffect(() => {
    if (!inside || !shopOpen) return
    const id = window.setInterval(() => setShopSeconds((s) => s + 1), 1000 / timeScale)
    return () => window.clearInterval(id)
  }, [inside, shopOpen, timeScale])

  useEffect(() => {
    if (!target) return
    const id = window.setInterval(() => {
      setHero((pos) => {
        if (pos.x === target.x && pos.y === target.y) return pos
        return {
          x: pos.x + Math.sign(target.x - pos.x),
          y: pos.y + Math.sign(target.y - pos.y),
        }
      })
    }, 110 / timeScale)
    return () => window.clearInterval(id)
  }, [target, timeScale])

  useEffect(() => {
    if (!target) return
    if (hero.x === target.x && hero.y === target.y) setTarget(null)
  }, [hero, target])

  useEffect(() => {
    if (!inside || !shopOpen || busy) return
    const id = window.setInterval(() => {
      setNpcs((list) => {
        if (list.length >= 7) return list
        const seed = npcId.current
        const productId = pickProduct(state, storeId, seed)
        if (!productId) return list
        const shelf = shelfPointForProduct(stockVisuals, productId)
        return [
          ...list,
          {
            id: npcId.current++,
            variant: (seed % 5) as CustomerVariant,
            x: DOOR_CELL.x,
            y: DOOR_CELL.y,
            path: chaoticPath(DOOR_CELL, shelf, seed),
            pathIndex: 0,
            productId,
            phase: "to_shelf",
            wait: 0,
            pace: 180 + (seed % 5) * 35,
            purchased: false,
            nameTag: NPC_NAMES[seed % NPC_NAMES.length]!,
          },
        ]
      })
    }, 2800 / timeScale)
    return () => window.clearInterval(id)
  }, [inside, shopOpen, busy, state, storeId, stockVisuals, timeScale])

  useEffect(() => {
    if (!inside) return
    const id = window.setInterval(() => {
      setNpcs((list) => {
        const out: Npc[] = []
        for (const npc of list) {
          let n = { ...npc }

          if (n.phase === "to_door" && n.pathIndex >= n.path.length - 1) continue

          if (n.phase === "at_shelf") {
            n.wait += 1
            const shelfWait = 2 + (n.id % 3)
            if (n.wait > shelfWait) {
              const cash = cashCells()[n.id % cashCells().length]!
              n.path = chaoticPath({ x: n.x, y: n.y }, cash, n.id + 7)
              n.pathIndex = 0
              n.phase = "to_cash"
              n.wait = 0
            }
            out.push(n)
            continue
          }

          if (n.phase === "at_cash") {
            const serving = out.some((other) => other.phase === "at_cash")
            if (serving) {
              out.push(n)
              continue
            }
            n.wait += 1
            const cashWait = cashierCount > 0 ? 2 : 4
            if (!n.purchased && n.wait === 1) {
              n.purchased = true
              const left =
                state.inventory.find((r) => r.storeId === storeId && r.productId === n.productId)?.quantity ?? 0
              if (left > 0) onCustomerPurchase(n.productId)
            }
            if (n.wait > cashWait) {
              n.path = chaoticPath({ x: n.x, y: n.y }, DOOR_CELL, n.id + 11)
              n.pathIndex = 0
              n.phase = "to_door"
              n.wait = 0
            }
            out.push(n)
            continue
          }

          if (n.pathIndex >= n.path.length - 1) {
            if (n.phase === "to_shelf") n.phase = "at_shelf"
            else if (n.phase === "to_cash") n.phase = "at_cash"
            n.wait = 0
            out.push(n)
            continue
          }

          const pt = n.path[n.pathIndex + 1]!
          out.push({
            ...n,
            x: pt.x,
            y: pt.y,
            pathIndex: n.pathIndex + 1,
          })
        }
        return out
      })
    }, 67 / timeScale)
    return () => window.clearInterval(id)
  }, [inside, timeScale, onCustomerPurchase, state.inventory, storeId, cashierCount])

  const enterShop = () => {
    setZooming(true)
    window.setTimeout(() => {
      setInside(true)
      setZooming(false)
    }, 550)
  }

  const openZone = (zone: (typeof SIM_ZONES)[number]) => {
    onTab(zone.tab, zone.stockFocus ? { stockFocus: zone.stockFocus } : undefined)
    const c = zone.cells[0]
    if (c) setTarget({ x: c.x, y: c.y })
  }

  const activeZone = (zone: (typeof SIM_ZONES)[number]) => zone.tab === activeTab

  if (!inside) {
    return (
      <div className={cn("sim-outer sim-outer-full sim-outer-street", zooming && "sim-outer-zoom")}>
        <SimCollapsibleHead
          title="Улица"
          clock={clock}
          stats={topStats}
          timeControls={timeControls}
        />
        <div className="sim-center sim-center-full">
          <p className="sim-caption">Нажмите на ларёк</p>
          <button type="button" className="sim-stall-hit" onClick={enterShop} aria-label="Войти в ларёк">
            <PixelBusinessWorld stage={state.meta.businessStage} storeCount={state.upgrade.storeCount} animate />
            <span className="sim-stall-label">▶ {STAGE_LABELS[state.meta.businessStage]}</span>
          </button>
        </div>
      </div>
    )
  }

  return (
    <div
      className={cn(
        "sim-outer sim-outer-full sim-outer-inside sim-outer-enter",
        `sim-wall-${state.shop.interior.wallStyle}`,
        `sim-floor-${state.shop.interior.floorStyle}`,
      )}
    >
      <div className="sim-shell-inside">
        <SimCollapsibleHead
          title={`${STAGE_LABELS[state.meta.businessStage]} · зал`}
          clock={clock}
          showBanner
          stats={topStats}
          timeControls={timeControls}
          trailing={
            <button type="button" className="sim-exit-street" onClick={() => setInside(false)} aria-label="На улицу">
              <ZoneSprite zone="street" />
            </button>
          }
        />

        <div className="sim-playfield">
          {wide ? <ShopFurnitureShelfBanner /> : null}
          <div
            className="sim-grid"
            style={{
              gridTemplateColumns: `repeat(${GRID_W}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${GRID_H}, minmax(0, 1fr))`,
            }}
          >
          {Array.from({ length: GRID_W * GRID_H }).map((_, i) => {
            const x = i % GRID_W
            const y = Math.floor(i / GRID_W)
            const aisle = aisleCells().some((c) => c.x === x && c.y === y)
            const isWall = x === GRID_W - 1 || y === GRID_H - 1
            const tileVariant = (x + y) % 2 === 0 ? "a" : "b"
            return (
              <button
                key={`${x}-${y}`}
                type="button"
                className={cn(
                  "sim-cell",
                  `sim-tile-${tileVariant}`,
                  isWall && "sim-cell-wall",
                  aisle && "sim-cell-path",
                  isShelfCell(x, y) && "sim-cell-shelf",
                  isWarehouseCell(x, y) && "sim-cell-warehouse",
                  isCashCell(x, y) && "sim-cell-cash",
                  x === 4 && y >= 1 && y <= 6 && "sim-cell-divider",
                )}
                onClick={() => setTarget({ x, y })}
                aria-label={`Клетка ${x},${y}`}
              />
            )
          })}

          <div className="sim-warehouse-wall" style={rectStyle(warehouseCells())} aria-hidden />

          {wide
            ? warehouseCells().map((cell, wi) => {
                const row = stockVisuals[wi % Math.max(1, stockVisuals.length)]
                if (!row) return null
                return (
                  <WarehouseCell
                    key={`wh-${cell.x}-${cell.y}`}
                    cell={cell}
                    row={row}
                    onSelect={() => {
                      onSelectProduct(row.productId)
                      onTab("stock", { stockFocus: "warehouse" })
                    }}
                  />
                )
              })
            : null}

          {shelfCells().map((cell) => {
            const idx = cell.x - 1
            const row = shelfByCell.get(idx)
            return (
              <div key={`s-${cell.x}`} className="sim-shelf-slot" style={cellStyle(cell.x, cell.y)}>
                {row ? (
                  <button
                    type="button"
                    className={cn("sim-shelf-sku", selectedProductId === row.productId && "sim-shelf-sku-active")}
                    onClick={() => {
                      onSelectProduct(row.productId)
                      onTab("stock", { stockFocus: "shelf" })
                      setTarget({ x: cell.x, y: cell.y })
                    }}
                    title={`${row.name} ${row.shelfLabel}`}
                  >
                    <ProductSprite sku={row.sku} className="scale-[0.42]" pulse={row.onShelf <= 5 && row.onShelf > 0} />
                    <span className="sim-shelf-qty">{row.shelfLabel}</span>
                  </button>
                ) : (
                  <span className="sim-shelf-empty" />
                )}
              </div>
            )
          })}

          <button
            type="button"
            className={cn("sim-zone-hit sim-zone-furniture", !wide && "sim-zone-hit-icon-only")}
            style={rectStyle(cashCells())}
            onClick={() => openZone(SIM_ZONES.find((z) => z.id === "cash")!)}
            aria-label="Касса"
          >
            <ShopFurnitureCash active={activeTab === "cash"} iconOnly={!wide} />
          </button>

          <button
            type="button"
            className={cn("sim-zone-hit sim-zone-furniture", !wide && "sim-zone-hit-icon-only")}
            style={rectStyle(
              SIM_ZONES.find((z) => z.id === "ledger")!.cells,
            )}
            onClick={() => openZone(SIM_ZONES.find((z) => z.id === "ledger")!)}
            aria-label="Чеки"
          >
            <ShopFurnitureLedger active={activeTab === "ledger"} iconOnly={!wide} />
          </button>

          {SIM_ZONES.filter((z) => !["cash", "ledger"].includes(z.id)).map((zone) => {
            const cells = zone.id === "warehouse" ? warehouseCells() : zone.cells
            const iconOnly = !wide
            return (
              <button
                key={zone.id}
                type="button"
                className={cn(
                  "sim-zone-hit sim-zone-multi",
                  iconOnly && "sim-zone-hit-icon-only",
                  zone.id === "warehouse" && iconOnly && "sim-zone-hit-warehouse-full",
                )}
                style={rectStyle(cells)}
                onClick={() => openZone(zone)}
                aria-label={zone.id}
              >
                <ZoneSprite zone={zone.id} active={activeZone(zone)} compact={iconOnly} />
              </button>
            )
          })}

          {npcs.map((npc) => (
            <div key={npc.id} className="sim-npc" style={cellStyle(npc.x, npc.y)} aria-hidden>
              <span className="sim-npc-tag">{npc.nameTag}</span>
              <PixelCustomerTopDown variant={npc.variant} />
            </div>
          ))}

          <div className="sim-hero" style={cellStyle(hero.x, hero.y)}>
            <HeroTopDown />
          </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function WarehouseCell({
  cell,
  row,
  onSelect,
}: {
  cell: { x: number; y: number }
  row: ReturnType<typeof buildStockVisuals>[number]
  onSelect: () => void
}) {
  return (
    <button type="button" className="sim-wh-cell" style={cellStyle(cell.x, cell.y)} onClick={onSelect}>
      <ProductSprite sku={row.sku} className="scale-[0.36]" />
      <div className="sim-wh-bars">
        {Array.from({ length: row.warehouseMaxSections }).map((_, i) => (
          <span key={i} className={cn("sim-wh-bar", i < row.warehouseFilledSections && "sim-wh-bar-on")} />
        ))}
      </div>
      <span className="sim-wh-label">{row.warehouseLabel}</span>
    </button>
  )
}

function SideStat({ title, value, hint }: { title: string; value: string; hint: string }) {
  return (
    <div className="sim-side-stat">
      <span className="sim-side-title">{title}</span>
      <strong className="sim-side-value">{value}</strong>
      <span className="sim-side-hint">{hint}</span>
    </div>
  )
}

function HeroTopDown() {
  return (
    <svg viewBox="0 0 16 16" className="sim-hero-svg" shapeRendering="crispEdges" aria-hidden>
      <rect x="5" y="1" width="6" height="4" fill="#264653" />
      <rect x="6" y="2" width="4" height="2" fill="#f4a261" />
      <rect x="4" y="6" width="8" height="6" fill="#2a9d8f" stroke="#111" />
      <rect x="3" y="7" width="2" height="3" fill="#f4a261" />
      <rect x="11" y="7" width="2" height="3" fill="#f4a261" />
      <rect x="5" y="12" width="2" height="3" fill="#1d3557" />
      <rect x="9" y="12" width="2" height="3" fill="#1d3557" />
      <rect x="12" y="7" width="3" height="4" fill="#ffd166" stroke="#111" />
    </svg>
  )
}