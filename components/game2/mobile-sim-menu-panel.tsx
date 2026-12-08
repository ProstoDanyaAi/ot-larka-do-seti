"use client"

import { SimTimeControls } from "@/components/game2/sim-time-controls"
import { useMobileGameMenu } from "@/components/game2/mobile-game-menu"
import { ShopFurnitureShelfBanner } from "@/components/pixel/shop-furniture"

function SideStat({ title, value, hint }: { title: string; value: string; hint: string }) {
  return (
    <div className="sim-side-stat">
      <span className="sim-side-title">{title}</span>
      <strong className="sim-side-value">{value}</strong>
      <span className="sim-side-hint">{hint}</span>
    </div>
  )
}

export function MobileSimMenuPanel() {
  const { simSnapshot, simTimeActions } = useMobileGameMenu()
  if (!simSnapshot || !simTimeActions) return null

  return (
    <>
      {simSnapshot.inside ? <ShopFurnitureShelfBanner /> : null}
      <div className="sim-top-stats">
        <SideStat title="Поставки" value={String(simSnapshot.deliveries)} hint="закупок" />
        <SideStat title="Полки" value={String(simSnapshot.freeShelf)} hint={`/${simSnapshot.shelfCapacity}`} />
        <SideStat title="Склад" value={String(simSnapshot.freeWarehouse)} hint={`/${simSnapshot.warehouseCapacity}`} />
        <SideStat title="В точке" value={String(simSnapshot.units)} hint="шт." />
      </div>
      <SimTimeControls
        shopSeconds={simSnapshot.shopSeconds}
        timeScale={simSnapshot.timeScale}
        shopOpen={simSnapshot.shopOpen}
        onTimeScale={simTimeActions.onTimeScale}
        onToggleShop={simTimeActions.onToggleShop}
      />
    </>
  )
}