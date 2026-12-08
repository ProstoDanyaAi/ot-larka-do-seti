"use client"

import { ProductSprite } from "@/components/pixel/product-sprites"
import { LOW_STOCK_THRESHOLD, skuFromProduct, type ProductSku } from "@/lib/product-catalog"
import type { GameState } from "@/lib/game-types"
import { cn } from "cn"

export type ShopZone =
  | "door"
  | "cash"
  | "receipts"
  | "warehouse"
  | "automation"
  | "reports"
  | "growth"

const ZONES: Array<{ id: ShopZone; label: string; hint: string; style: string }> = [
  { id: "door", label: "Дверь", hint: "Симуляция дней", style: "left-[4%] top-[38%] h-[42%] w-[16%]" },
  { id: "cash", label: "Касса", hint: "Деньги и вывод", style: "right-[6%] top-[46%] h-[22%] w-[22%]" },
  { id: "receipts", label: "Чеки", hint: "Операции", style: "right-[30%] top-[52%] h-[18%] w-[14%]" },
  { id: "warehouse", label: "Склад", hint: "Остатки", style: "left-[24%] top-[22%] h-[30%] w-[48%]" },
  { id: "automation", label: "Бот", hint: "Автозаказ", style: "left-[6%] top-[62%] h-[16%] w-[14%]" },
  { id: "reports", label: "Отчёт", hint: "Сверка", style: "left-[22%] top-[62%] h-[16%] w-[14%]" },
  { id: "growth", label: "Рост", hint: "Сеть", style: "right-[6%] top-[22%] h-[18%] w-[18%]" },
]

export function PixelShopInterior({
  state,
  activeZone,
  onZone,
  selectedProductId,
  onSelectProduct,
  storeId,
}: {
  state: GameState
  activeZone: ShopZone | null
  onZone: (zone: ShopZone) => void
  selectedProductId: number
  onSelectProduct: (id: number) => void
  storeId: number
}) {
  const shelfItems = state.products
    .map((p) => {
      const inv = state.inventory.find((i) => i.storeId === storeId && i.productId === p.id)
      const sku = skuFromProduct(p)
      return { product: p, inv, sku }
    })
    .filter((x) => x.sku)

  const selected = state.products.find((p) => p.id === selectedProductId)
  const selectedSku = skuFromProduct(selected)

  return (
    <div className="pixel-panel overflow-hidden">
      <div className="border-b-4 border-black bg-[#1f2438] px-3 py-2 text-[0.55rem] uppercase">
        Интерьер · кликайте зоны · день {state.meta.currentDay}
      </div>

      <div className="relative aspect-[16/10] min-h-[280px] w-full bg-[#d8c3a5]">
        <div className="absolute inset-0 bg-[linear-gradient(180deg,#8ecae6_0%,#8ecae6_35%,#d8c3a5_35%)]" />
        <div className="absolute right-[8%] bottom-[28%] left-[8%] h-[45%] border-4 border-black bg-[#f4e1c1]" />

        {ZONES.map((z) => (
          <button
            key={z.id}
            type="button"
            className={cn(
              "absolute border-4 border-black bg-[#ffd166]/75 text-left transition hover:bg-[#ffd166]",
              "font-[family-name:var(--font-pixel)] text-[0.45rem] leading-tight uppercase",
              z.style,
              activeZone === z.id && "ring-4 ring-[#4cc9f0] ring-offset-2 ring-offset-black",
            )}
            onClick={() => onZone(z.id)}
          >
            <span className="block px-1 pt-1">{z.label}</span>
            <span className="block px-1 pb-1 text-[0.38rem] opacity-80">{z.hint}</span>
          </button>
        ))}

        <div className="pointer-events-none absolute left-[26%] top-[24%] flex h-[26%] w-[44%] flex-wrap items-end gap-2 p-2">
          {shelfItems.map(({ product, inv, sku }) => {
            const qty = inv?.quantity ?? 0
            const low = qty > 0 && qty <= LOW_STOCK_THRESHOLD
            const empty = qty === 0
            return (
              <button
                key={product.id}
                type="button"
                className={cn(
                  "pointer-events-auto flex flex-col items-center border-2 border-black bg-white/70 p-1",
                  selectedProductId === product.id && "bg-[#ffd166]",
                  empty && "opacity-40",
                  low && "animate-pulse border-[#e63946]",
                )}
                onClick={() => onSelectProduct(product.id)}
                title={`${product.name}: ${qty} шт.`}
              >
                <ProductSprite sku={sku as ProductSku} pulse={selectedProductId === product.id} className="scale-75" />
                <span className="text-[0.55rem]">{qty}</span>
              </button>
            )
          })}
        </div>

        {selectedSku ? (
          <div className="pointer-events-none absolute right-[8%] bottom-[8%] flex items-end gap-2">
            <ProductSprite sku={selectedSku} pulse className="scale-125" />
            <p className="max-w-28 text-xs leading-tight">
              <strong>{selected?.name}</strong>
            </p>
          </div>
        ) : null}
      </div>
    </div>
  )
}