"use client"

import { useCallback, useMemo, useState } from "react"

import { GameHud } from "@/components/game2/game-hud"
import { MobileGameMenuProvider } from "@/components/game2/mobile-game-menu"
import { PixelSimulator } from "@/components/game2/pixel-simulator"
import type { useGameSession } from "@/components/game2/use-game-session"
import { ProductSprite } from "@/components/pixel/product-sprites"
import type { GameState } from "@/lib/game-types"
import { formatMoney } from "@/lib/format"
import { skuFromProduct } from "@/lib/product-catalog"
import { buildStockVisuals } from "@/lib/sim-stock-visual"
import type { OpenTabOptions } from "@/components/game2/pixel-simulator"
import { hasStoreLicense, licenseOffer } from "@/lib/shop-systems"
import { INTERIOR_FLOORS, INTERIOR_WALLS, type FloorStyle, type WallStyle } from "@/lib/shop-catalog"
import type { DayCloseReport } from "@/lib/game-types"

export type PlayTab = "day" | "cash" | "stock" | "ledger" | "auto" | "staff" | "growth"

const TABS: Array<{ id: PlayTab; label: string; help: string }> = [
  { id: "day", label: "День", help: "Пустить покупателей" },
  { id: "cash", label: "Касса", help: "Выручка и вывод" },
  { id: "stock", label: "Склад", help: "Закупки" },
  { id: "ledger", label: "Чеки", help: "Все операции" },
  { id: "auto", label: "Авто", help: "Заказ и спрос" },
  { id: "staff", label: "Персонал", help: "Кассиры и грузчики" },
  { id: "growth", label: "Рост", help: "Ларёк → сеть" },
]

const TAB_COPY: Record<PlayTab, { title: string; text: string }> = {
  day: {
    title: "Новый игровой день",
    text: "Покупатели заходят с улицы. Система сама проводит продажи, потом автозаказ (если включён) и пересчёт спроса.",
  },
  cash: {
    title: "Касса",
    text: "Деньги магазина и ваш личный вывод — разные суммы. Продажа списывает товар и увеличивает кассу.",
  },
  stock: {
    title: "Склад и закупки",
    text: "Выберите товар на полке слева или в списке. Закупка уменьшает кассу и пополняет остаток.",
  },
  ledger: {
    title: "Чеки и операции",
    text: "Каждая строка — одно действие. Уже проведённые операции не откатываются.",
  },
  auto: {
    title: "Автоматизация",
    text: "Доступна после открытия магазина. При низком остатке система закажет товар в конце дня.",
  },
  staff: {
    title: "Сотрудники",
    text: "Кассир ускоряет очередь на кассе. Грузчик в конце дня запускает автозакупку по правилам.",
  },
  growth: {
    title: "Развитие бизнеса",
    text: "Сначала ларёк, затем магазин, потом филиалы. Покраска стен и пола влияет на интерьер зала.",
  },
}

type Session = ReturnType<typeof useGameSession>

export function PlayScreen({
  session,
  onMenu,
}: {
  session: Session
  onMenu: () => void
}) {
  const { state, busy, storeId, setStoreId, dayLog, actions } = session
  const [tab, setTab] = useState<PlayTab>("day")
  const [panelOpen, setPanelOpen] = useState(false)
  const [stockFocus, setStockFocus] = useState<"shelf" | "warehouse">("shelf")
  const [shopOpen, setShopOpen] = useState(state.shop.interior.doorOpen)
  const [dayReport, setDayReport] = useState<DayCloseReport | null>(null)
  const [timeScale, setTimeScale] = useState(1)
  const [days, setDays] = useState("1")
  const [qty, setQty] = useState("1")
  const [withdraw, setWithdraw] = useState("500")
  const [productId, setProductId] = useState(state.products[0]?.id ?? 1)
  const [opQuery, setOpQuery] = useState("")

  const product = state.products.find((p) => p.id === productId)
  const sku = skuFromProduct(product)

  const inventory = useMemo(
    () => state.inventory.filter((i) => i.storeId === storeId),
    [state.inventory, storeId],
  )

  const operations = useMemo(() => {
    const q = opQuery.trim().toLowerCase()
    return state.operations.filter((op) => {
      if (!q) return true
      return `${op.note} ${op.storeName}`.toLowerCase().includes(q)
    })
  }, [state.operations, opQuery])

  const upgradePct = Math.min(100, (state.meta.totalSalesCount / state.rules.stallToShop.minSales) * 100)

  const stockVisuals = useMemo(() => buildStockVisuals(state, storeId), [state, storeId])

  const openTab = (next: PlayTab, opts?: OpenTabOptions) => {
    setTab(next)
    if (opts?.stockFocus) setStockFocus(opts.stockFocus)
    setPanelOpen(true)
  }

  const onCustomerPurchase = useCallback(
    (productId: number) => {
      void actions.customerSale(productId)
    },
    [actions],
  )

  const showProductPicker = tab === "stock"

  return (
    <MobileGameMenuProvider>
      <div className="game2-play game2-play-fullscreen">
        <div className="game2-stage-full">
          <GameHud
            state={state}
            mobileMenu={{
              tabs: TABS,
              activeTab: tab,
              onTab: (t) => openTab(t),
              onSave: () => void actions.save(),
              onMainMenu: onMenu,
              busy,
              panelOpen,
            }}
          />
          <div className="game2-stage-wrap game2-stage-wrap-full">
          <PixelSimulator
            state={state}
            activeTab={tab}
            onTab={openTab}
            storeId={storeId}
            selectedProductId={productId}
            onSelectProduct={setProductId}
            onCustomerPurchase={onCustomerPurchase}
            busy={busy}
            shopOpen={shopOpen}
            onShopOpenChange={(open) => {
              setShopOpen(open)
              void actions.setInterior({ doorOpen: open })
            }}
            cashierCount={state.shop.employees.filter((e) => e.storeId === storeId && e.role === "cashier").length}
            timeScale={timeScale}
            onTimeScaleChange={setTimeScale}
          />
        </div>

        {!panelOpen ? (
          <div className="game2-float-actions game2-float-actions--wide">
            <button
              type="button"
              className="game2-btn game2-btn-ghost"
              disabled={busy}
              onClick={() => void actions.save()}
            >
              Сохранить
            </button>
            <button type="button" className="game2-btn game2-btn-ghost" onClick={onMenu}>
              В меню
            </button>
          </div>
        ) : null}
      </div>

      {panelOpen ? (
        <aside className="game2-panel game2-panel-overlay" role="dialog" aria-modal>
          <div className="game2-panel-overlay-head">
            <button type="button" className="game2-btn game2-btn-ghost" onClick={() => setPanelOpen(false)}>
              ← В зал
            </button>
            <span className="game2-panel-overlay-title">{TAB_COPY[tab].title}</span>
          </div>
          <nav className="game2-tabs" aria-label="Разделы магазина">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={tab === t.id ? "game2-tab game2-tab-active" : "game2-tab"}
                onClick={() => openTab(t.id)}
                title={t.help}
              >
                {t.label}
              </button>
            ))}
          </nav>

          <div className="game2-panel-head">
            <h2>{TAB_COPY[tab].title}</h2>
            <p>{TAB_COPY[tab].text}</p>
          </div>

          <div className="game2-panel-body">
            <label className="game2-field">
              Точка
              <select
                className="game2-input"
                value={storeId}
                onChange={(e) => setStoreId(Number(e.target.value))}
              >
                {state.stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>

            {showProductPicker ? (
              <>
                {sku ? (
                  <div className="game2-product-pick">
                    <ProductSprite sku={sku} pulse />
                    <div>
                      <strong>{product?.name}</strong>
                      <p className="text-xs opacity-80">Закуп {formatMoney(product?.wholesalePrice ?? 0)}</p>
                    </div>
                  </div>
                ) : null}
                <label className="game2-field">
                  Товар
                  <select
                    className="game2-input"
                    value={productId}
                    onChange={(e) => setProductId(Number(e.target.value))}
                  >
                    {state.products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            ) : null}

            {tab === "day" ? (
              <DayPanel
                days={days}
                setDays={setDays}
                busy={busy}
                dayLog={dayLog}
                economics={state.shop.economics}
                report={dayReport}
                onRun={() => void actions.simulate(Number(days) || 1)}
                onCloseDay={async () => {
                  const r = await actions.closeDay()
                  if (r) {
                    setDayReport(r)
                    setShopOpen(false)
                  }
                }}
              />
            ) : null}
            {tab === "cash" ? (
              <CashPanel
                state={state}
                qty={qty}
                setQty={setQty}
                withdraw={withdraw}
                setWithdraw={setWithdraw}
                busy={busy}
                onSale={() => void actions.sale(productId, Number(qty) || 1)}
                onWithdraw={() => void actions.withdraw(Number(withdraw) || 0)}
              />
            ) : null}
            {tab === "stock" ? (
              <StockPanel
                focus={stockFocus}
                stockVisuals={stockVisuals}
                inventory={inventory}
                qty={qty}
                setQty={setQty}
                busy={busy}
                productId={productId}
                onSelectProduct={setProductId}
                license={licenseOffer(state, productId)}
                hasLicense={hasStoreLicense(state, storeId, productId)}
                onBuyLicense={() => void actions.buyLicense(productId)}
                onPurchase={() => void actions.purchase(productId, Number(qty) || 1)}
              />
            ) : null}
            {tab === "ledger" ? (
              <LedgerPanel operations={operations} opQuery={opQuery} setOpQuery={setOpQuery} />
            ) : null}
            {tab === "auto" ? (
              <AutoPanel state={state} busy={busy} actions={actions} />
            ) : null}
            {tab === "staff" ? <StaffPanel state={state} storeId={storeId} busy={busy} onHire={(r) => void actions.hire(r)} /> : null}
            {tab === "growth" ? (
              <GrowthPanel
                state={state}
                busy={busy}
                upgradePct={upgradePct}
                actions={actions}
                onInterior={(body) => void actions.setInterior(body)}
              />
            ) : null}
          </div>

          <div className="game2-panel-foot">
            <button type="button" className="game2-btn game2-btn-ghost" onClick={() => void actions.save()} disabled={busy}>
              Сохранить
            </button>
            <button type="button" className="game2-btn game2-btn-ghost" onClick={onMenu}>
              В меню
            </button>
          </div>
        </aside>
      ) : null}
      </div>
    </MobileGameMenuProvider>
  )
}

function DayPanel({
  days,
  setDays,
  busy,
  dayLog,
  economics,
  report,
  onRun,
  onCloseDay,
}: {
  days: string
  setDays: (v: string) => void
  busy: boolean
  dayLog: string[]
  economics: GameState["shop"]["economics"]
  report: DayCloseReport | null
  onRun: () => void
  onCloseDay: () => void
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="game2-stat-grid">
        <Stat label="Аренда/день" value={`${economics.rentPerDay} ₽`} />
        <Stat label="Свет/день" value={`${economics.powerPerDay} ₽`} />
        <Stat label="Зарплаты/день" value={`${economics.employeeWagesPerDay} ₽`} />
      </div>
      <button type="button" className="game2-btn game2-btn-secondary" disabled={busy} onClick={onCloseDay}>
        Закрыть день → отчёт и закупки
      </button>
      {report ? (
        <div className="game2-stat">
          <strong>Отчёт за день {report.day}</strong>
          <p className="text-xs mt-1">Продаж: {report.salesCount} · выручка {report.salesRevenue} ₽</p>
          <p className="text-xs">Расходы: {report.totalExpenses} ₽ · итог {report.net} ₽</p>
          {report.stockerRuns > 0 ? (
            <p className="text-xs opacity-80">Грузчики сделали закупок: {report.stockerRuns}</p>
          ) : null}
        </div>
      ) : null}
      <label className="game2-field">
        Быстрая симуляция дней (офлайн)
        <input className="game2-input" value={days} onChange={(e) => setDays(e.target.value)} inputMode="numeric" />
      </label>
      <button type="button" className="game2-btn" disabled={busy} onClick={onRun}>
        Пропустить дни (авто-покупатели)
      </button>
      {dayLog.length ? (
        <ul className="game2-log">
          {dayLog.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

function CashPanel({
  state,
  qty,
  setQty,
  withdraw,
  setWithdraw,
  busy,
  onSale,
  onWithdraw,
}: {
  state: GameState
  qty: string
  setQty: (v: string) => void
  withdraw: string
  setWithdraw: (v: string) => void
  busy: boolean
  onSale: () => void
  onWithdraw: () => void
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="game2-stat-grid">
        <Stat label="Касса" value={formatMoney(state.totals.storeCash)} />
        <Stat label="Выручка (7 дн.)" value={formatMoney(state.totals.revenue)} />
        <Stat label="У вас" value={formatMoney(state.meta.playerWithdrawn)} />
      </div>
      <label className="game2-field">
        Продать, шт.
        <input className="game2-input" value={qty} onChange={(e) => setQty(e.target.value)} />
      </label>
      <button type="button" className="game2-btn" disabled={busy} onClick={onSale}>
        Пробить чек
      </button>
      <label className="game2-field">
        Забрать из кассы
        <input className="game2-input" value={withdraw} onChange={(e) => setWithdraw(e.target.value)} />
      </label>
      <button type="button" className="game2-btn game2-btn-secondary" disabled={busy} onClick={onWithdraw}>
        Переложить себе
      </button>
    </div>
  )
}

function StockPanel({
  focus,
  stockVisuals,
  inventory,
  qty,
  setQty,
  busy,
  productId,
  onSelectProduct,
  license,
  hasLicense,
  onBuyLicense,
  onPurchase,
}: {
  focus: "shelf" | "warehouse"
  stockVisuals: ReturnType<typeof buildStockVisuals>
  inventory: GameState["inventory"]
  qty: string
  setQty: (v: string) => void
  busy: boolean
  productId: number
  onSelectProduct: (id: number) => void
  license: ReturnType<typeof licenseOffer>
  hasLicense: boolean
  onBuyLicense: () => void
  onPurchase: () => void
}) {
  return (
    <div className="flex flex-col gap-3">
      {license && !hasLicense ? (
        <div className="game2-stat">
          <p className="text-sm">Лицензия на «{license.productName}»: {license.cost} ₽</p>
          <button type="button" className="game2-btn mt-2" disabled={busy} onClick={onBuyLicense}>
            Купить лицензию
          </button>
        </div>
      ) : null}
      <p className="text-sm opacity-90">
        {focus === "shelf"
          ? "Полки: заполненные секции и остаток на витрине (например 5/50)."
          : "Склад: отдельное помещение, запас сверх витрины."}
      </p>
      <label className="game2-field">
        Закупить, шт.
        <input className="game2-input" value={qty} onChange={(e) => setQty(e.target.value)} />
      </label>
      <button type="button" className="game2-btn" disabled={busy || Boolean(license && !hasLicense)} onClick={onPurchase}>
        Принять поставку
      </button>
      <div className="game2-stock-list">
        {stockVisuals.map((row) => {
          const label = focus === "shelf" ? row.shelfLabel : row.warehouseLabel
          const sections = focus === "shelf" ? row.shelfFilledSections : row.warehouseFilledSections
          const max = focus === "shelf" ? row.shelfMaxSections : row.warehouseMaxSections
          return (
            <button
              key={row.productId}
              type="button"
              className="game2-stock-row w-full text-left"
              onClick={() => onSelectProduct(row.productId)}
              style={productId === row.productId ? { outline: "2px solid #4cc9f0" } : undefined}
            >
              <ProductSprite sku={row.sku} className="scale-75" />
              <span className="flex-1 text-sm">
                {row.name} · {label}
              </span>
              <span className="flex gap-0.5">
                {Array.from({ length: max }).map((_, i) => (
                  <span
                    key={i}
                    className="inline-block h-3 w-1.5 border border-black"
                    style={{ background: i < sections ? "#4cc9f0" : "#1f2438" }}
                  />
                ))}
              </span>
            </button>
          )
        })}
      </div>
      {focus === "warehouse" ? (
        <p className="text-xs opacity-75">
          Всего на точке:{" "}
          {inventory.reduce((s, r) => s + r.quantity, 0)} шт.
        </p>
      ) : null}
    </div>
  )
}

function LedgerPanel({
  operations,
  opQuery,
  setOpQuery,
}: {
  operations: GameState["operations"]
  opQuery: string
  setOpQuery: (v: string) => void
}) {
  return (
    <div className="flex flex-col gap-3">
      <input
        className="game2-input"
        placeholder="Поиск по чеку"
        value={opQuery}
        onChange={(e) => setOpQuery(e.target.value)}
      />
      <ul className="game2-ledger">
        {operations.slice(0, 25).map((op) => (
          <li key={op.id}>
            <span className="opacity-70">д{op.gameDay}</span> · {op.note} ·{" "}
            <strong>{formatMoney(op.cashDelta)}</strong>
          </li>
        ))}
      </ul>
    </div>
  )
}

function AutoPanel({ state, busy, actions }: { state: GameState; busy: boolean; actions: Session["actions"] }) {
  const rule = state.automation[0]
  return (
    <div className="flex flex-col gap-3">
      {rule ? (
        <>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={Boolean(rule.enabled)}
              onChange={(e) =>
                void actions.patchAutomation({
                  id: rule.id,
                  enabled: e.target.checked,
                  minQuantity: rule.minQuantity,
                  orderQuantity: rule.orderQuantity,
                })
              }
            />
            Автозаказ при низком остатке
          </label>
          <p className="text-xs opacity-80">Порог {rule.minQuantity} шт., заказ {rule.orderQuantity} шт.</p>
        </>
      ) : null}
      <button type="button" className="game2-btn game2-btn-ghost" disabled={busy} onClick={() => void actions.resetAdaptation()}>
        Сбросить адаптацию спроса
      </button>
    </div>
  )
}

function StaffPanel({
  state,
  storeId,
  busy,
  onHire,
}: {
  state: GameState
  storeId: number
  busy: boolean
  onHire: (role: "cashier" | "stocker") => void
}) {
  const team = state.shop.employees.filter((e) => e.storeId === storeId)
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm opacity-90">Кассир — очередь быстрее. Грузчик — закупки при закрытии дня.</p>
      <button type="button" className="game2-btn" disabled={busy} onClick={() => onHire("cashier")}>
        Нанять кассира (380 ₽/день)
      </button>
      <button type="button" className="game2-btn game2-btn-secondary" disabled={busy} onClick={() => onHire("stocker")}>
        Нанять грузчика (320 ₽/день)
      </button>
      <ul className="game2-ledger">
        {team.map((e) => (
          <li key={e.id}>
            {e.role === "cashier" ? "Кассир" : "Грузчик"} · {e.dailyWage} ₽/день
          </li>
        ))}
      </ul>
    </div>
  )
}

function GrowthPanel({
  state,
  busy,
  upgradePct,
  actions,
  onInterior,
}: {
  state: GameState
  busy: boolean
  upgradePct: number
  actions: Session["actions"]
  onInterior: (body: { wallStyle?: WallStyle; floorStyle?: FloorStyle }) => void
}) {
  return (
    <div className="flex flex-col gap-3">
      <label className="game2-field">
        Цвет стен
        <select
          className="game2-input"
          value={state.shop.interior.wallStyle}
          onChange={(e) => onInterior({ wallStyle: e.target.value as WallStyle })}
        >
          {INTERIOR_WALLS.map((w) => (
            <option key={w} value={w}>
              {w}
            </option>
          ))}
        </select>
      </label>
      <label className="game2-field">
        Пол
        <select
          className="game2-input"
          value={state.shop.interior.floorStyle}
          onChange={(e) => onInterior({ floorStyle: e.target.value as FloorStyle })}
        >
          {INTERIOR_FLOORS.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
      </label>
      <p className="text-sm">
        Продаж: {state.meta.totalSalesCount}/{state.rules.stallToShop.minSales}
      </p>
      <div className="game2-progress-track">
        <div className="game2-progress" style={{ width: `${upgradePct}%` }} />
      </div>
      <button type="button" className="game2-btn" disabled={busy || !state.upgrade.canShop} onClick={() => void actions.upgradeShop()}>
        Ларёк → магазин ({formatMoney(state.rules.stallToShop.fee)})
      </button>
      <button
        type="button"
        className="game2-btn game2-btn-secondary"
        disabled={busy || !(state.upgrade.canNetwork || state.upgrade.canExpandWithinNetwork)}
        onClick={() => void actions.openBranch()}
      >
        Открыть филиал ({formatMoney(state.rules.shopToNetwork.openStoreCost)})
      </button>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="game2-stat">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}
