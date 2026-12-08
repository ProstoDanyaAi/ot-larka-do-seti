"use client"

import { useEffect, useRef } from "react"
import { toast } from "sonner"

import { LOW_STOCK_THRESHOLD } from "@/lib/product-catalog"
import type { GameState } from "@/lib/game-types"

export function useStockAlerts(state: GameState, storeId: number) {
  const lastQtyRef = useRef<Map<number, number>>(new Map())

  useEffect(() => {
    for (const row of state.inventory) {
      if (row.storeId !== storeId) continue
      const prev = lastQtyRef.current.get(row.productId)
      if (prev === row.quantity) continue
      const isFirstRead = !lastQtyRef.current.has(row.productId)
      lastQtyRef.current.set(row.productId, row.quantity)

      if (isFirstRead) {
        if (row.quantity === 0) {
          toast.error(`Нет на складе: ${row.productName}`, { description: "Нужна закупка." })
        } else if (row.quantity <= LOW_STOCK_THRESHOLD) {
          toast.warning(`Мало: ${row.productName}`, { description: `${row.quantity} шт.` })
        }
        continue
      }
      if (prev === undefined) continue

      if (row.quantity === 0 && prev > 0) {
        toast.error(`Закончился: ${row.productName}`, { description: "Склад пуст — закупите товар." })
      } else if (row.quantity > 0 && row.quantity <= LOW_STOCK_THRESHOLD && prev > LOW_STOCK_THRESHOLD) {
        toast.warning(`Заканчивается: ${row.productName}`, { description: `Осталось ${row.quantity} шт.` })
      }
    }
  }, [state.inventory, storeId])
}