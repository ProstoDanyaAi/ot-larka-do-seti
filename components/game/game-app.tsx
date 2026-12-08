"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import {
  BotIcon,
  ChartLineIcon,
  PackageIcon,
  RotateCcwIcon,
  SparklesIcon,
  StoreIcon,
  TruckIcon,
  UsersIcon,
  WalletIcon,
} from "lucide-react"
import { toast } from "sonner"

import { useStockAlerts } from "@/components/game/use-stock-alerts"
import { PixelShopInterior, type ShopZone } from "@/components/pixel/pixel-shop-interior"
import { ProductSprite } from "@/components/pixel/product-sprites"
import { STAGE_LABELS, type GameState } from "@/lib/game-types"
import { formatMoney } from "@/lib/format"
import { skuFromProduct } from "@/lib/product-catalog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
const ZONE_TITLES: Record<ShopZone, string> = {
  door: "У двери",
  cash: "Касса",
  receipts: "Чеки",
  warehouse: "Склад",
  automation: "Автоматизация",
  reports: "Отчёты",
  growth: "Развитие",
}

const ZONE_HINTS: Record<ShopZone, string> = {
  door: "Пропустите покупателей — симуляция игровых дней",
  cash: "Выручка, касса и вывод денег игроку",
  receipts: "Лента всех операций магазина",
  warehouse: "Закупки, остатки и спрос",
  automation: "Автозаказ и адаптация спроса",
  reports: "Сверка за период",
  growth: "От ларька к торговой сети",
}

const OPERATION_LABELS: Record<string, string> = {
  purchase: "Закупка",
  sale: "Продажа",
  withdrawal: "Вывод игроку",
  auto_purchase: "Автозаказ",
  stage_upgrade: "Развитие",
  open_store: "Новая точка",
}

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error ?? "Ошибка запроса")
  return data as T
}

export function GameApp({
  initialState,
  onStateChange,
}: {
  initialState: GameState
  onStateChange?: (state: GameState) => void
}) {
  const [state, setState] = useState<GameState>(initialState)
  const [loading, setLoading] = useState(false)
  const [simulateDays, setSimulateDays] = useState("3")
  const [purchaseQty, setPurchaseQty] = useState("10")
  const [saleQty, setSaleQty] = useState("1")
  const [withdrawAmount, setWithdrawAmount] = useState("500")
  const [selectedStoreId, setSelectedStoreId] = useState(String(initialState.stores[0]?.id ?? 1))
  const [selectedProductId, setSelectedProductId] = useState(String(initialState.products[0]?.id ?? 1))
  const [inventoryQuery, setInventoryQuery] = useState("")
  const [operationsQuery, setOperationsQuery] = useState("")
  const [operationsType, setOperationsType] = useState("all")
  const [simulationLog, setSimulationLog] = useState<string[]>([])
  const [activeZone, setActiveZone] = useState<ShopZone>("cash")

  const applyState = useCallback(
    (next: GameState) => {
      setState(next)
      onStateChange?.(next)
    },
    [onStateChange],
  )

  useEffect(() => {
    setState(initialState)
  }, [initialState])

  const refresh = useCallback(async () => api<GameState>("/api/game/state"), [])

  const run = useCallback(
    async (fn: () => Promise<GameState | { state: GameState; logs: string[] }>) => {
      setLoading(true)
      try {
        const result = await fn()
        if ("state" in result) {
          applyState(result.state)
          setSimulationLog(result.logs.slice(-12))
        } else {
          applyState(result)
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Что-то пошло не так")
      } finally {
        setLoading(false)
      }
    },
    [applyState],
  )

  useEffect(() => {
    setSelectedStoreId(String(state.stores[0]?.id ?? 1))
  }, [state.stores])

  const stageLabel = STAGE_LABELS[state.meta.businessStage]
  const mainStore = state.stores[0]
  const selectedProduct = state.products.find((p) => p.id === Number(selectedProductId))
  const selectedSku = skuFromProduct(selectedProduct)

  useStockAlerts(state, Number(selectedStoreId))

  const filteredInventory = useMemo(() => {
    const q = inventoryQuery.trim().toLowerCase()
    return state.inventory.filter((row) => {
      if (String(row.storeId) !== selectedStoreId) return false
      if (!q) return true
      const blob = `${row.productName} ${row.category}`.toLowerCase()
      return blob.includes(q)
    })
  }, [inventoryQuery, selectedStoreId, state.inventory])

  const filteredOperations = useMemo(() => {
    const q = operationsQuery.trim().toLowerCase()
    return state.operations.filter((op) => {
      if (operationsType !== "all" && op.type !== operationsType) return false
      if (!q) return true
      return `${op.note} ${op.storeName} ${op.type}`.toLowerCase().includes(q)
    })
  }, [operationsQuery, operationsType, state.operations])

  const itemsByOp = useMemo(() => {
    const map = new Map<number, typeof state.operationItems>()
    for (const item of state.operationItems) {
      const list = map.get(item.operationId) ?? []
      list.push(item)
      map.set(item.operationId, list)
    }
    return map
  }, [state.operationItems])

  const upgradeProgress = Math.min(
    100,
    (state.meta.totalSalesCount / state.rules.stallToShop.minSales) * 100,
  )

  return (
    <div className="flex w-full flex-col gap-6 p-2 pb-6 md:p-4">
      <header className="pixel-panel flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-1">
          <p className="text-[0.65rem] tracking-widest uppercase opacity-80">Игровой режим</p>
          <h2 className="text-sm font-semibold uppercase">{stageLabel} · день {state.meta.currentDay}</h2>
          <p className="text-xs opacity-80">
            Касса и личный вывод разделены. Спрос адаптируется, прошлые операции не откатываются.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled={loading} onClick={() => run(refresh)}>
            <RotateCcwIcon data-icon="inline-start" />
            Обновить
          </Button>
          <Button
            variant="destructive"
            disabled={loading}
            onClick={() => {
              if (!confirm("Сбросить прогресс и начать заново?")) return
              void run(() => api<GameState>("/api/game/reset", { method: "POST" }))
            }}
          >
            Сброс
          </Button>
        </div>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard title="День" value={`${state.meta.currentDay}`} hint={stageLabel} icon={ChartLineIcon} />
        <KpiCard title="Касса" value={formatMoney(state.totals.storeCash)} hint="В магазине" icon={StoreIcon} />
        <KpiCard title="Вывели" value={formatMoney(state.meta.playerWithdrawn)} hint="Ваш карман" icon={WalletIcon} />
        <KpiCard title="Выручка" value={formatMoney(state.totals.revenue)} hint={`Период ${state.totals.fromDay}–${state.totals.toDay}`} icon={UsersIcon} />
      </section>

      <PixelShopInterior
        state={state}
        activeZone={activeZone}
        onZone={setActiveZone}
        selectedProductId={Number(selectedProductId)}
        onSelectProduct={(id) => setSelectedProductId(String(id))}
        storeId={Number(selectedStoreId)}
      />

      <Card>
        <CardHeader>
          <CardTitle>{ZONE_TITLES[activeZone]}</CardTitle>
          <CardDescription>{ZONE_HINTS[activeZone]}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {selectedSku && activeZone !== "receipts" ? (
            <div className="flex items-center gap-3 border-2 border-black bg-[#1f2438] p-3">
              <ProductSprite sku={selectedSku} pulse />
              <div className="text-sm">
                <p className="font-semibold">{selectedProduct?.name}</p>
                <p className="opacity-80">Выбрано на полке — действия ниже применятся к нему</p>
              </div>
            </div>
          ) : null}

          {activeZone === "door" ? (
            <>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="simulate-days">Покупатели у двери — симуляция дней</FieldLabel>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Input
                      id="simulate-days"
                      inputMode="numeric"
                      value={simulateDays}
                      onChange={(e) => setSimulateDays(e.target.value)}
                      className="sm:max-w-32"
                    />
                    <Button
                      disabled={loading}
                      onClick={() =>
                        run(() =>
                          api("/api/game/simulate", {
                            method: "POST",
                            body: JSON.stringify({ days: Number(simulateDays) || 1 }),
                          }),
                        )
                      }
                    >
                      <SparklesIcon data-icon="inline-start" />
                      Открыть день
                    </Button>
                  </div>
                </Field>
              </FieldGroup>
              {simulationLog.length > 0 ? (
                <ScrollArea className="h-28 border-2 border-black p-3">
                  <ul className="flex flex-col gap-1 text-xs">
                    {simulationLog.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </ScrollArea>
              ) : null}
            </>
          ) : null}

          {activeZone === "cash" ? (
            <div className="grid gap-4 md:grid-cols-2">
              <ReportItem label="Касса магазина" value={formatMoney(state.totals.storeCash)} />
              <ReportItem label="Выручка периода" value={formatMoney(state.totals.revenue)} />
              <ReportItem label="Активы" value={formatMoney(state.totals.totalAssets)} />
              <ReportItem label="Забрали себе" value={formatMoney(state.meta.playerWithdrawn)} />
              <FieldGroup className="md:col-span-2">
                <Field>
                  <FieldLabel htmlFor="withdraw">Забрать из кассы</FieldLabel>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Input id="withdraw" value={withdrawAmount} onChange={(e) => setWithdrawAmount(e.target.value)} />
                    <Button
                      variant="outline"
                      disabled={loading}
                      onClick={() =>
                        run(() =>
                          api<GameState>("/api/game/withdraw", {
                            method: "POST",
                            body: JSON.stringify({ amount: Number(withdrawAmount) || 0 }),
                          }),
                        )
                      }
                    >
                      <WalletIcon data-icon="inline-start" />
                      Вывести
                    </Button>
                  </div>
                </Field>
              </FieldGroup>
              <div className="flex flex-wrap items-end gap-2 md:col-span-2">
                <Field>
                  <FieldLabel htmlFor="sale-qty">Продажа, шт</FieldLabel>
                  <Input id="sale-qty" value={saleQty} onChange={(e) => setSaleQty(e.target.value)} className="max-w-24" />
                </Field>
                <Button
                  disabled={loading}
                  onClick={() =>
                    run(() =>
                      api<GameState>("/api/game/sale", {
                        method: "POST",
                        body: JSON.stringify({
                          storeId: Number(selectedStoreId),
                          productId: Number(selectedProductId),
                          quantity: Number(saleQty) || 1,
                        }),
                      }),
                    )
                  }
                >
                  <PackageIcon data-icon="inline-start" />
                  Пробить чек
                </Button>
              </div>
            </div>
          ) : null}

          {activeZone === "warehouse" ? (
            <WarehousePanel
              state={state}
              selectedStoreId={selectedStoreId}
              setSelectedStoreId={setSelectedStoreId}
              inventoryQuery={inventoryQuery}
              setInventoryQuery={setInventoryQuery}
              purchaseQty={purchaseQty}
              setPurchaseQty={setPurchaseQty}
              loading={loading}
              run={run}
              selectedProductId={selectedProductId}
              filteredInventory={filteredInventory}
            />
          ) : null}

          {activeZone === "receipts" ? (
            <OperationsPanel
              operationsQuery={operationsQuery}
              setOperationsQuery={setOperationsQuery}
              operationsType={operationsType}
              setOperationsType={setOperationsType}
              filteredOperations={filteredOperations}
              itemsByOp={itemsByOp}
            />
          ) : null}

          {activeZone === "automation" ? (
            <AutomationPanel state={state} loading={loading} run={run} />
          ) : null}

          {activeZone === "reports" ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <ReportItem label="Выручка" value={formatMoney(state.totals.revenue)} />
              <ReportItem label="Закупки" value={formatMoney(state.totals.purchases)} />
              <ReportItem label="Поток кассы" value={formatMoney(state.totals.netStoreCashFlow)} />
              <ReportItem label="Вывод" value={formatMoney(state.totals.withdrawals)} />
              <ReportItem label="Активы" value={formatMoney(state.totals.totalAssets)} />
              <ReportItem label="Продаж" value={String(state.totals.salesCount)} />
            </div>
          ) : null}

          {activeZone === "growth" ? (
            <GrowthPanel state={state} loading={loading} run={run} upgradeProgress={upgradeProgress} />
          ) : null}
        </CardContent>
      </Card>

      {loading ? <Skeleton className="h-1 w-full" /> : null}
      {mainStore ? (
        <p className="text-center text-xs opacity-70">
          Главная точка: {mainStore.name}. Автосохранение: data/game.db
        </p>
      ) : null}
    </div>
  )
}

function KpiCard({
  title,
  value,
  hint,
  icon: Icon,
}: {
  title: string
  value: string
  hint: string
  icon: React.ComponentType<{ className?: string }>
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
        <CardDescription>{title}</CardDescription>
        <Icon className="text-muted-foreground size-4" />
      </CardHeader>
      <CardContent className="flex flex-col gap-1">
        <p className="text-xl font-semibold">{value}</p>
        <p className="text-muted-foreground text-xs">{hint}</p>
      </CardContent>
    </Card>
  )
}

function ReportItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-2 border-black bg-[#1f2438] p-4">
      <p className="text-sm opacity-80">{label}</p>
      <p className="text-lg font-semibold">{value}</p>
    </div>
  )
}

function WarehousePanel({
  state,
  selectedStoreId,
  setSelectedStoreId,
  inventoryQuery,
  setInventoryQuery,
  purchaseQty,
  setPurchaseQty,
  loading,
  run,
  selectedProductId,
  filteredInventory,
}: {
  state: GameState
  selectedStoreId: string
  setSelectedStoreId: (v: string) => void
  inventoryQuery: string
  setInventoryQuery: (v: string) => void
  purchaseQty: string
  setPurchaseQty: (v: string) => void
  loading: boolean
  run: (fn: () => Promise<GameState | { state: GameState; logs: string[] }>) => void
  selectedProductId: string
  filteredInventory: GameState["inventory"]
}) {
  return (
  <div className="flex flex-col gap-4">
      <label htmlFor="store-inv">Магазин </label>
      <select
        id="store-inv"
        className="border-2 border-black bg-background h-9 px-3 text-sm"
        value={selectedStoreId}
        onChange={(e) => setSelectedStoreId(e.target.value)}
      >
        {state.stores.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>
    <Input placeholder="Поиск" value={inventoryQuery} onChange={(e) => setInventoryQuery(e.target.value)} />
    <div className="flex flex-wrap gap-2">
      <Input value={purchaseQty} onChange={(e) => setPurchaseQty(e.target.value)} className="max-w-24" />
      <Button
        disabled={loading}
        onClick={() =>
          run(() =>
            api<GameState>("/api/game/purchase", {
              method: "POST",
              body: JSON.stringify({
                storeId: Number(selectedStoreId),
                productId: Number(selectedProductId),
                quantity: Number(purchaseQty) || 1,
              }),
            }),
          )
        }
      >
        <TruckIcon data-icon="inline-start" />
        Закупка
      </Button>
    </div>
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Товар</TableHead>
          <TableHead>Остаток</TableHead>
          <TableHead>Цена</TableHead>
          <TableHead>Спрос</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {filteredInventory.map((row) => {
          const adapt = state.adaptation.find((a) => a.storeId === row.storeId && a.productId === row.productId)
          const sku = skuFromProduct(state.products.find((p) => p.id === row.productId))
          return (
            <TableRow key={`${row.storeId}-${row.productId}`}>
              <TableCell>
                <div className="flex items-center gap-2">
                  {sku ? <ProductSprite sku={sku} className="scale-75" /> : null}
                  {row.productName}
                </div>
              </TableCell>
              <TableCell>{row.quantity}</TableCell>
              <TableCell>{formatMoney(row.sellPrice)}</TableCell>
              <TableCell>×{(adapt?.demandMultiplier ?? 1).toFixed(2)}</TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  </div>
  )
}

function OperationsPanel({
  operationsQuery,
  setOperationsQuery,
  operationsType,
  setOperationsType,
  filteredOperations,
  itemsByOp,
}: {
  operationsQuery: string
  setOperationsQuery: (v: string) => void
  operationsType: string
  setOperationsType: (v: string) => void
  filteredOperations: GameState["operations"]
  itemsByOp: Map<number, GameState["operationItems"]>
}) {
  return (
    <div className="flex flex-col gap-4">
      <Input
        placeholder="Поиск по чеку"
        value={operationsQuery}
        onChange={(e) => setOperationsQuery(e.target.value)}
      />
      <select
        className="border-2 border-black bg-background h-9 px-3 text-sm"
        value={operationsType}
        onChange={(e) => setOperationsType(e.target.value)}
      >
        <option value="all">Все типы</option>
        {Object.entries(OPERATION_LABELS).map(([key, label]) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </select>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>День</TableHead>
            <TableHead>Тип</TableHead>
            <TableHead>Касса</TableHead>
            <TableHead>Детали</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredOperations.map((op) => {
            const lines = itemsByOp.get(op.id) ?? []
            return (
              <TableRow key={op.id}>
                <TableCell>{op.gameDay}</TableCell>
                <TableCell>
                  <Badge variant="outline">{OPERATION_LABELS[op.type] ?? op.type}</Badge>
                </TableCell>
                <TableCell>{formatMoney(op.cashDelta)}</TableCell>
                <TableCell className="max-w-xs text-xs">
                  <p>{op.note}</p>
                  {lines.length > 0 ? (
                    <p className="mt-1 opacity-70">{lines.map((l) => `${l.productName} ×${l.quantity}`).join(", ")}</p>
                  ) : null}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}

function AutomationPanel({
  state,
  loading,
  run,
}: {
  state: GameState
  loading: boolean
  run: (fn: () => Promise<GameState | { state: GameState; logs: string[] }>) => void
}) {
  return (
    <div className="flex flex-col gap-4">
      {state.automation.map((rule) => {
        const store = state.stores.find((s) => s.id === rule.storeId)
        return (
          <div key={rule.id} className="flex flex-col gap-3 border-2 border-black p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-medium">{store?.name}</p>
                <p className="text-xs opacity-70">Автозаказ при низком остатке</p>
              </div>
              <div className="flex items-center gap-2">
                <BotIcon className="size-4" />
                <Switch
                  checked={Boolean(rule.enabled)}
                  onCheckedChange={(enabled) =>
                    run(() =>
                      api<GameState>("/api/game/automation", {
                        method: "PATCH",
                        body: JSON.stringify({
                          id: rule.id,
                          enabled,
                          minQuantity: rule.minQuantity,
                          orderQuantity: rule.orderQuantity,
                        }),
                      }),
                    )
                  }
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel>Порог</FieldLabel>
                <Input
                  defaultValue={rule.minQuantity}
                  onBlur={(e) =>
                    run(() =>
                      api<GameState>("/api/game/automation", {
                        method: "PATCH",
                        body: JSON.stringify({
                          id: rule.id,
                          enabled: Boolean(rule.enabled),
                          minQuantity: Number(e.target.value) || rule.minQuantity,
                          orderQuantity: rule.orderQuantity,
                        }),
                      }),
                    )
                  }
                />
              </Field>
              <Field>
                <FieldLabel>Заказ, шт</FieldLabel>
                <Input
                  defaultValue={rule.orderQuantity}
                  onBlur={(e) =>
                    run(() =>
                      api<GameState>("/api/game/automation", {
                        method: "PATCH",
                        body: JSON.stringify({
                          id: rule.id,
                          enabled: Boolean(rule.enabled),
                          minQuantity: rule.minQuantity,
                          orderQuantity: Number(e.target.value) || rule.orderQuantity,
                        }),
                      }),
                    )
                  }
                />
              </Field>
            </div>
          </div>
        )
      })}
      <Button
        variant="outline"
        disabled={loading}
        onClick={() => run(() => api<GameState>("/api/game/adaptation/reset", { method: "POST" }))}
      >
        Сбросить адаптацию
      </Button>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>День</TableHead>
            <TableHead>Причина</TableHead>
            <TableHead>Спрос</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {state.adaptationLog.slice(0, 8).map((row) => (
            <TableRow key={row.id}>
              <TableCell>{row.gameDay}</TableCell>
              <TableCell className="max-w-md text-xs">{row.reason}</TableCell>
              <TableCell>{row.newMultiplier.toFixed(2)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

function GrowthPanel({
  state,
  loading,
  run,
  upgradeProgress,
}: {
  state: GameState
  loading: boolean
  run: (fn: () => Promise<GameState | { state: GameState; logs: string[] }>) => void
  upgradeProgress: number
}) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="border-2 border-black p-4">
        <p className="mb-2 font-semibold">Ларёк → магазин</p>
        <Progress value={upgradeProgress} />
        <p className="mt-2 text-sm">
          Продажи {state.meta.totalSalesCount}/{state.rules.stallToShop.minSales}
        </p>
        <Button
          className="mt-3"
          disabled={loading || !state.upgrade.canShop}
          onClick={() =>
            run(() =>
              api<GameState>("/api/game/upgrade", {
                method: "POST",
                body: JSON.stringify({ action: "to_shop" }),
              }),
            )
          }
        >
          Открыть магазин
        </Button>
      </div>
      <div className="border-2 border-black p-4">
        <p className="mb-2 font-semibold">Сеть</p>
        <p className="text-sm">
          Точек: {state.upgrade.storeCount}/{state.rules.shopToNetwork.maxStores}
        </p>
        <Button
          className="mt-3"
          variant="secondary"
          disabled={loading || !(state.upgrade.canNetwork || state.upgrade.canExpandWithinNetwork)}
          onClick={() =>
            run(() =>
              api<GameState>("/api/game/upgrade", {
                method: "POST",
                body: JSON.stringify({ action: "open_store" }),
              }),
            )
          }
        >
          Открыть филиал
        </Button>
      </div>
    </div>
  )
}
