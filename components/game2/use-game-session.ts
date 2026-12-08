"use client"

import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"

import { GameClient } from "@/lib/game-client"
import { hasContinueSave } from "@/lib/game-settings"
import { LOW_STOCK_THRESHOLD } from "@/lib/product-catalog"
import { ensureGameState } from "@/lib/ensure-game-state"
import type { GameState } from "@/lib/game-types"

export function useGameSession(initialState: GameState) {
  const [state, setState] = useState(() => ensureGameState(initialState))
  const [busy, setBusy] = useState(false)
  const [dayLog, setDayLog] = useState<string[]>([])
  const [storeId, setStoreId] = useState(initialState.stores[0]?.id ?? 1)

  const canContinue = hasContinueSave(state)

  const apply = useCallback((next: GameState | unknown) => {
    const normalized = ensureGameState(next)
    setState(normalized)
    checkStockAlerts(normalized, storeId)
    return normalized
  }, [storeId])

  const run = useCallback(
    async <T,>(fn: () => Promise<T>, okMessage?: string): Promise<T | undefined> => {
      setBusy(true)
      try {
        const result = await fn()
        if (okMessage) toast.success(okMessage)
        return result
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Не получилось")
        return undefined
      } finally {
        setBusy(false)
      }
    },
    [],
  )

  useEffect(() => {
    if (state.stores.some((s) => s.id === storeId)) return
    setStoreId(state.stores[0]?.id ?? 1)
  }, [state.stores, storeId])

  const actions = {
    refresh: () => run(async () => apply(await GameClient.state())),
    newGame: () =>
      run(async () => {
        const next = apply(await GameClient.reset())
        setDayLog([])
        return next
      }, "Новая игра"),
    save: () =>
      run(async () => {
        const r = await GameClient.save()
        apply(r.state)
        return r.savedAt
      }, "Игра сохранена"),
    purchase: (productId: number, qty: number) =>
      run(async () => apply(await GameClient.purchase(storeId, productId, qty)), "Поставка принята"),
    sale: (productId: number, qty: number) =>
      run(async () => apply(await GameClient.sale(storeId, productId, qty)), "Продажа"),
    customerSale: async (productId: number) => {
      try {
        apply(await GameClient.sale(storeId, productId, 1))
      } catch {
        /* нет остатка — покупатель уходит без покупки */
      }
    },
    withdraw: (amount: number) =>
      run(async () => apply(await GameClient.withdraw(amount)), "Деньги у вас"),
    simulate: (days: number) =>
      run(async () => {
        const r = await GameClient.simulate(days)
        apply(r.state)
        setDayLog(r.logs.slice(-8))
        return r
      }, `+${days} игр. дн.`),
    upgradeShop: () => run(async () => apply(await GameClient.upgrade("to_shop")), "Открыт магазин!"),
    openBranch: () => run(async () => apply(await GameClient.upgrade("open_store")), "Новая точка"),
    patchAutomation: (body: Parameters<typeof GameClient.automation>[0]) =>
      run(async () => apply(await GameClient.automation(body))),
    resetAdaptation: () => run(async () => apply(await GameClient.resetAdaptation()), "Адаптация сброшена"),
    buyLicense: (productId: number) =>
      run(async () => apply(await GameClient.license(storeId, productId)), "Лицензия куплена"),
    hire: (role: "cashier" | "stocker") =>
      run(async () => apply(await GameClient.hire(storeId, role)), "Сотрудник нанят"),
    setInterior: (body: Parameters<typeof GameClient.interior>[0]) =>
      run(async () => apply(await GameClient.interior(body))),
    closeDay: async () => {
      setBusy(true)
      try {
        const r = await GameClient.closeDay(storeId)
        apply(r.state)
        return r.report
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Не получилось")
        return undefined
      } finally {
        setBusy(false)
      }
    },
  }

  return { state, busy, storeId, setStoreId, canContinue, dayLog, actions }
}

const alerted = new Set<string>()

function checkStockAlerts(state: GameState, storeId: number) {
  for (const row of state.inventory) {
    if (row.storeId !== storeId) continue
    const key = `${row.productId}:${row.quantity}`
    if (alerted.has(key)) continue
    if (row.quantity === 0) {
      alerted.add(key)
      toast.error(`${row.productName} закончился`)
    } else if (row.quantity <= LOW_STOCK_THRESHOLD) {
      alerted.add(key)
      toast.warning(`${row.productName}: осталось ${row.quantity}`)
    }
  }
}