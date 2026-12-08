import type { DayCloseReport, GameState } from "@/lib/game-types"
import type { EmployeeRole, FloorStyle, WallStyle } from "@/lib/shop-catalog"

export async function gameApi<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  })
  const data = (await res.json().catch(() => ({}))) as { error?: string; ok?: boolean } & T
  if (!res.ok) throw new Error(data.error ?? `Ошибка сервера ${res.status}`)
  if ("ok" in data && data.ok === false) throw new Error(data.error ?? "Ошибка")
  return data as T
}

export const GameClient = {
  state: () => gameApi<GameState>("/api/game/state"),
  reset: () => gameApi<GameState>("/api/game/reset", { method: "POST", body: "{}" }),
  save: () =>
    gameApi<{ ok: true; savedAt: string; state: GameState }>("/api/game/save", {
      method: "POST",
      body: "{}",
    }),
  purchase: (storeId: number, productId: number, quantity: number) =>
    gameApi<GameState>("/api/game/purchase", {
      method: "POST",
      body: JSON.stringify({ storeId, productId, quantity }),
    }),
  sale: (storeId: number, productId: number, quantity: number) =>
    gameApi<GameState>("/api/game/sale", {
      method: "POST",
      body: JSON.stringify({ storeId, productId, quantity }),
    }),
  withdraw: (amount: number) =>
    gameApi<GameState>("/api/game/withdraw", {
      method: "POST",
      body: JSON.stringify({ amount }),
    }),
  simulate: (days: number) =>
    gameApi<{ state: GameState; logs: string[] }>("/api/game/simulate", {
      method: "POST",
      body: JSON.stringify({ days }),
    }),
  automation: (body: {
    id: number
    enabled: boolean
    minQuantity: number
    orderQuantity: number
  }) =>
    gameApi<GameState>("/api/game/automation", {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  resetAdaptation: () => gameApi<GameState>("/api/game/adaptation/reset", { method: "POST" }),
  upgrade: (action: "to_shop" | "open_store") =>
    gameApi<GameState>("/api/game/upgrade", {
      method: "POST",
      body: JSON.stringify({ action }),
    }),
  license: async (storeId: number, productId: number) => {
    const data = await gameApi<{ ok: true; state: GameState }>("/api/game/license", {
      method: "POST",
      body: JSON.stringify({ storeId, productId }),
    })
    return data.state
  },
  hire: async (storeId: number, role: EmployeeRole) => {
    const data = await gameApi<{ ok: true; state: GameState }>("/api/game/employee", {
      method: "POST",
      body: JSON.stringify({ storeId, role }),
    })
    return data.state
  },
  interior: async (body: { wallStyle?: WallStyle; floorStyle?: FloorStyle; doorOpen?: boolean }) => {
    const data = await gameApi<{ ok: true; state: GameState }>("/api/game/interior", {
      method: "POST",
      body: JSON.stringify(body),
    })
    return data.state
  },
  closeDay: (storeId: number) =>
    gameApi<{ state: GameState; report: DayCloseReport }>("/api/game/close-day", {
      method: "POST",
      body: JSON.stringify({ storeId }),
    }),
}