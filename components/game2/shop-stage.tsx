"use client"

import { PixelBusinessWorld, PixelHeroMerchant } from "@/components/pixel/pixel-sprites"
import { ProductSprite } from "@/components/pixel/product-sprites"
import { skuFromProduct } from "@/lib/product-catalog"
import type { GameState } from "@/lib/game-types"
import type { PlayTab } from "@/components/game2/play-screen"
import { cn } from "cn"

const HOTSPOTS: Array<{
  tab: PlayTab
  title: string
  hint: string
  className: string
}> = [
  { tab: "day", title: "Дверь", hint: "Новый день", className: "left-[3%] top-[42%] h-[38%] w-[17%]" },
  { tab: "stock", title: "Полки", hint: "Склад", className: "left-[24%] top-[20%] h-[34%] w-[46%]" },
  { tab: "cash", title: "Касса", hint: "Деньги", className: "right-[5%] top-[44%] h-[24%] w-[20%]" },
  { tab: "ledger", title: "Чеки", hint: "Операции", className: "right-[26%] top-[52%] h-[18%] w-[14%]" },
  { tab: "growth", title: "Вывеска", hint: "Рост", className: "right-[5%] top-[18%] h-[20%] w-[18%]" },
]

export function ShopStage({
  state,
  activeTab,
  onTab,
  storeId,
  selectedProductId,
  onSelectProduct,
}: {
  state: GameState
  activeTab: PlayTab
  onTab: (tab: PlayTab) => void
  storeId: number
  selectedProductId: number
  onSelectProduct: (id: number) => void
}) {
  const shelf = state.products
    .map((p) => {
      const inv = state.inventory.find((i) => i.storeId === storeId && i.productId === p.id)
      const sku = skuFromProduct(p)
      return sku ? { p, inv, sku } : null
    })
    .filter(Boolean)

  return (
    <div className="game2-stage-wrap">
      <div className="game2-stage">
      <PixelBusinessWorld
        stage={state.meta.businessStage}
        storeCount={state.upgrade.storeCount}
        animate
      />
      <div className="game2-interior relative min-h-[220px]">
        {HOTSPOTS.map((h) => (
          <button
            key={h.tab}
            type="button"
            className={cn("game2-hotspot", h.className, activeTab === h.tab && "game2-hotspot-active")}
            onClick={() => onTab(h.tab)}
          >
            <span className="game2-hotspot-title">{h.title}</span>
            <span className="game2-hotspot-hint">{h.hint}</span>
          </button>
        ))}

        <div className="absolute bottom-[8%] left-[26%] flex max-w-[48%] flex-wrap gap-1">
          {shelf.map((item) => {
            if (!item) return null
            const qty = item.inv?.quantity ?? 0
            return (
              <button
                key={item.p.id}
                type="button"
                className={cn(
                  "flex flex-col items-center border-2 border-black bg-white/80 px-1 py-0.5",
                  selectedProductId === item.p.id && "bg-[#ffd166] ring-2 ring-[#4cc9f0]",
                  qty === 0 && "opacity-40",
                )}
                onClick={() => {
                  onSelectProduct(item.p.id)
                  onTab("stock")
                }}
              >
                <ProductSprite sku={item.sku} className="scale-[0.65]" />
                <span className="text-[10px]">{qty}</span>
              </button>
            )
          })}
        </div>

        <div className="absolute bottom-[6%] left-[8%] flex items-end gap-2">
          <PixelHeroMerchant className="size-20" />
          <p className="max-w-32 text-[11px] leading-tight">Борис следит за залом. Жмите подсвеченные зоны.</p>
        </div>
      </div>
      </div>
    </div>
  )
}