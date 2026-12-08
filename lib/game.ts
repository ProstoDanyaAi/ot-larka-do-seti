import { getDb, reseedDatabase } from "@/lib/db"
import {
  DAILY_EXPENSES,
  EMPLOYEE_DEF,
  LICENSE_BY_SKU,
  type EmployeeRole,
  type FloorStyle,
  type WallStyle,
} from "@/lib/shop-catalog"
import type { DayCloseReport, ShopSystems } from "@/lib/game-types"
import {
  type AdaptationLogRow,
  type AdaptationRow,
  type AutomationRow,
  type BusinessStage,
  type GameState,
  type InventoryRow,
  type OperationItemRow,
  type OperationRow,
  type OperationType,
  type ProductRow,
  type StoreRow,
  UPGRADE_RULES,
} from "@/lib/game-types"

export type { GameState } from "@/lib/game-types"
export { STAGE_LABELS, UPGRADE_RULES } from "@/lib/game-types"

type RowStore = {
  id: number
  name: string
  kind: string
  cash_balance: number
  is_active: number
  opened_on_day: number
}

type RowProduct = {
  id: number
  sku: string
  name: string
  category: string
  wholesale_price: number
  retail_price: number
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}

function roundMoney(n: number) {
  return Math.round(n * 100) / 100
}

function getMeta() {
  return getDb()
    .prepare(
      `SELECT current_day as currentDay, business_stage as businessStage, player_withdrawn as playerWithdrawn,
              total_sales_count as totalSalesCount, saved_at as savedAt,
              wall_style as wallStyle, floor_style as floorStyle, door_open as doorOpen
       FROM game_meta WHERE id = 1`,
    )
    .get() as {
    currentDay: number
    businessStage: BusinessStage
    playerWithdrawn: number
    totalSalesCount: number
    savedAt: string | null
    wallStyle: string
    floorStyle: string
    doorOpen: number
  }
}

function loadShopSystems(meta: ReturnType<typeof getMeta>): ShopSystems {
  const db = getDb()
  const licenses = db
    .prepare(
      `SELECT sl.store_id as storeId, sl.product_id as productId, sl.purchased_on_day as purchasedOnDay,
              p.name as productName, p.sku as sku
       FROM store_licenses sl
       JOIN products p ON p.id = sl.product_id
       ORDER BY sl.store_id, p.name`,
    )
    .all() as ShopSystems["licenses"]

  const employees = db
    .prepare(
      `SELECT id, store_id as storeId, role, hired_on_day as hiredOnDay, daily_wage as dailyWage
       FROM employees ORDER BY store_id, id`,
    )
    .all() as ShopSystems["employees"]

  const fixtures = db
    .prepare(
      `SELECT id, store_id as storeId, fixture_type as fixtureType, slot_count as slotCount
       FROM store_fixtures ORDER BY store_id, id`,
    )
    .all() as ShopSystems["fixtures"]

  const economicsBase = DAILY_EXPENSES[meta.businessStage]
  const employeeWagesPerDay = employees.reduce((sum, e) => sum + e.dailyWage, 0)

  return {
    licenses,
    employees,
    fixtures,
    interior: {
      wallStyle: meta.wallStyle || "mint",
      floorStyle: meta.floorStyle || "tile",
      doorOpen: meta.doorOpen == null ? true : Boolean(meta.doorOpen),
    },
    economics: {
      rentPerDay: economicsBase.rent,
      powerPerDay: economicsBase.power,
      employeeWagesPerDay: roundMoney(employeeWagesPerDay),
    },
  }
}

function assertLicensed(storeId: number, product: RowProduct) {
  if (!(product.sku in LICENSE_BY_SKU)) return
  const row = getDb()
    .prepare(`SELECT 1 as ok FROM store_licenses WHERE store_id = ? AND product_id = ?`)
    .get(storeId, product.id) as { ok: number } | undefined
  if (!row) throw new Error(`Нужна лицензия на товар «${product.name}»`)
}

function stageCustomerBase(stage: BusinessStage, storeCount: number) {
  const stageFactor = stage === "stall" ? 1 : stage === "shop" ? 1.35 : 1.7
  return Math.round(8 * stageFactor * Math.sqrt(storeCount))
}

export function getGameState(): GameState {
  const db = getDb()
  const meta = getMeta()
  const stores = db
    .prepare(
      `SELECT id, name, kind, cash_balance as cashBalance, is_active as isActive, opened_on_day as openedOnDay
       FROM stores WHERE is_active = 1 ORDER BY id`,
    )
    .all() as StoreRow[]

  const products = db
    .prepare(
      `SELECT id, sku, name, category, wholesale_price as wholesalePrice, retail_price as retailPrice FROM products ORDER BY category, name`,
    )
    .all() as ProductRow[]

  const inventory = db
    .prepare(
      `SELECT i.store_id as storeId, i.product_id as productId, i.quantity, i.sell_price as sellPrice,
              p.name as productName, p.category, p.wholesale_price as wholesalePrice
       FROM inventory i JOIN products p ON p.id = i.product_id
       ORDER BY i.store_id, p.category, p.name`,
    )
    .all() as InventoryRow[]

  const adaptation = db
    .prepare(
      `SELECT store_id as storeId, product_id as productId, demand_multiplier as demandMultiplier,
              baseline_sales as baselineSales, recent_sales as recentSales, updated_on_day as updatedOnDay
       FROM adaptation_weights ORDER BY store_id, product_id`,
    )
    .all() as AdaptationRow[]

  const automation = db
    .prepare(
      `SELECT id, store_id as storeId, product_id as productId, enabled, min_quantity as minQuantity, order_quantity as orderQuantity
       FROM automation_rules ORDER BY store_id, id`,
    )
    .all() as AutomationRow[]

  const operations = db
    .prepare(
      `SELECT o.id, o.store_id as storeId, s.name as storeName, o.type, o.game_day as gameDay, o.created_at as createdAt,
              o.cash_delta as cashDelta, o.player_cash_delta as playerCashDelta, o.note, o.meta_json as metaJson
       FROM operations o JOIN stores s ON s.id = o.store_id
       ORDER BY o.id DESC LIMIT 200`,
    )
    .all() as OperationRow[]

  const operationItems = db
    .prepare(
      `SELECT oi.operation_id as operationId, oi.product_id as productId, p.name as productName, oi.quantity,
              oi.unit_price as unitPrice, oi.line_total as lineTotal
       FROM operation_items oi
       JOIN products p ON p.id = oi.product_id
       WHERE oi.operation_id IN (SELECT id FROM operations ORDER BY id DESC LIMIT 200)
       ORDER BY oi.operation_id DESC, oi.id`,
    )
    .all() as OperationItemRow[]

  const totals = computePeriodTotals(meta.currentDay)

  const upgrade = computeUpgradeOptions(meta, stores)

  const adaptationLog = db
    .prepare(
      `SELECT id, store_id as storeId, product_id as productId, game_day as gameDay, reason,
              old_multiplier as oldMultiplier, new_multiplier as newMultiplier
       FROM adaptation_log ORDER BY id DESC LIMIT 30`,
    )
    .all() as AdaptationLogRow[]

  const shop = loadShopSystems(meta)

  return {
    meta: {
      currentDay: meta.currentDay,
      businessStage: meta.businessStage,
      playerWithdrawn: meta.playerWithdrawn,
      totalSalesCount: meta.totalSalesCount,
      savedAt: meta.savedAt,
    },
    shop,
    stores,
    products,
    inventory,
    adaptation,
    automation,
    operations,
    operationItems,
    totals,
    upgrade,
    adaptationLog,
    rules: UPGRADE_RULES,
  }
}

function computePeriodTotals(currentDay: number) {
  const db = getDb()
  const fromDay = Math.max(1, currentDay - 6)
  const rows = db
    .prepare(
      `SELECT type, SUM(cash_delta) as cashSum, SUM(player_cash_delta) as playerSum, COUNT(*) as cnt
       FROM operations WHERE game_day BETWEEN ? AND ? GROUP BY type`,
    )
    .all(fromDay, currentDay) as Array<{
    type: string
    cashSum: number
    playerSum: number
    cnt: number
  }>

  let revenue = 0
  let purchases = 0
  let withdrawals = 0
  let salesCount = 0
  for (const r of rows) {
    if (r.type === "sale") {
      revenue += r.cashSum
      salesCount += r.cnt
    }
    if (r.type === "purchase" || r.type === "auto_purchase") purchases += Math.abs(r.cashSum)
    if (r.type === "withdrawal") withdrawals += Math.abs(r.playerSum)
  }

  const storeCash = (
    db.prepare(`SELECT COALESCE(SUM(cash_balance), 0) as v FROM stores WHERE is_active = 1`).get() as {
      v: number
    }
  ).v

  const stockValue = (
    db
      .prepare(
        `SELECT COALESCE(SUM(i.quantity * p.wholesale_price), 0) as v
         FROM inventory i JOIN products p ON p.id = i.product_id
         JOIN stores s ON s.id = i.store_id AND s.is_active = 1`,
      )
      .get() as { v: number }
  ).v

  return {
    fromDay,
    toDay: currentDay,
    revenue: roundMoney(revenue),
    purchases: roundMoney(purchases),
    withdrawals: roundMoney(withdrawals),
    netStoreCashFlow: roundMoney(revenue - purchases),
    salesCount,
    storeCash: roundMoney(storeCash),
    stockValue: roundMoney(stockValue),
    totalAssets: roundMoney(storeCash + stockValue),
  }
}

function computeUpgradeOptions(
  meta: ReturnType<typeof getMeta>,
  stores: Array<{ id: number; cashBalance: number }>,
) {
  const mainCash = stores[0]?.cashBalance ?? 0
  const canShop =
    meta.businessStage === "stall" &&
    mainCash >= UPGRADE_RULES.stallToShop.minCash + UPGRADE_RULES.stallToShop.fee &&
    meta.totalSalesCount >= UPGRADE_RULES.stallToShop.minSales

  const canNetwork =
    meta.businessStage === "shop" &&
    stores.length < UPGRADE_RULES.shopToNetwork.maxStores &&
    mainCash >= UPGRADE_RULES.shopToNetwork.openStoreCost

  const canExpandWithinNetwork =
    meta.businessStage === "network" &&
    stores.length < UPGRADE_RULES.shopToNetwork.maxStores &&
    mainCash >= UPGRADE_RULES.shopToNetwork.openStoreCost

  return { canShop, canNetwork, canExpandWithinNetwork, storeCount: stores.length }
}

function recordOperation(params: {
  storeId: number
  type: OperationType
  gameDay: number
  cashDelta: number
  playerCashDelta?: number
  note?: string
  meta?: Record<string, unknown>
  items?: Array<{ productId: number; quantity: number; unitPrice: number }>
}) {
  const db = getDb()
  const op = db
    .prepare(
      `INSERT INTO operations (store_id, type, game_day, cash_delta, player_cash_delta, note, meta_json)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      params.storeId,
      params.type,
      params.gameDay,
      roundMoney(params.cashDelta),
      roundMoney(params.playerCashDelta ?? 0),
      params.note ?? null,
      params.meta ? JSON.stringify(params.meta) : null,
    )

  const operationId = op.lastInsertRowid as number
  if (params.items?.length) {
    const insertItem = db.prepare(
      `INSERT INTO operation_items (operation_id, product_id, quantity, unit_price, line_total)
       VALUES (?, ?, ?, ?, ?)`,
    )
    for (const item of params.items) {
      insertItem.run(
        operationId,
        item.productId,
        item.quantity,
        item.unitPrice,
        roundMoney(item.quantity * item.unitPrice),
      )
    }
  }
  return operationId
}

export function manualPurchase(storeId: number, productId: number, quantity: number) {
  if (quantity <= 0) throw new Error("Количество должно быть больше нуля")
  const db = getDb()
  const meta = getMeta()
  const store = db.prepare(`SELECT * FROM stores WHERE id = ? AND is_active = 1`).get(storeId) as
    | RowStore
    | undefined
  if (!store) throw new Error("Магазин не найден")

  const product = db.prepare(`SELECT * FROM products WHERE id = ?`).get(productId) as RowProduct | undefined
  if (!product) throw new Error("Товар не найден")
  assertLicensed(storeId, product)

  const cost = roundMoney(product.wholesale_price * quantity)
  if (store.cash_balance < cost) {
    throw new Error(`Недостаточно денег в кассе магазина. Нужно ${cost} ₽, доступно ${roundMoney(store.cash_balance)} ₽`)
  }

  const tx = db.transaction(() => {
    db.prepare(`UPDATE stores SET cash_balance = cash_balance - ? WHERE id = ?`).run(cost, storeId)
    db.prepare(
      `INSERT INTO inventory (store_id, product_id, quantity, sell_price)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(store_id, product_id) DO UPDATE SET quantity = quantity + excluded.quantity`,
    ).run(storeId, productId, quantity, product.retail_price)

    recordOperation({
      storeId,
      type: "purchase",
      gameDay: meta.currentDay,
      cashDelta: -cost,
      note: `Закупка: ${product.name} × ${quantity}`,
      items: [{ productId, quantity, unitPrice: product.wholesale_price }],
    })
  })
  tx()
  return getGameState()
}

function applySale(storeId: number, productId: number, quantity: number, gameDay: number) {
  const db = getDb()
  const productRow = db.prepare(`SELECT * FROM products WHERE id = ?`).get(productId) as RowProduct | undefined
  if (!productRow) throw new Error("Товар не найден")
  assertLicensed(storeId, productRow)
  const inv = db
    .prepare(`SELECT quantity, sell_price as sellPrice FROM inventory WHERE store_id = ? AND product_id = ?`)
    .get(storeId, productId) as { quantity: number; sellPrice: number } | undefined
  if (!inv || inv.quantity < quantity) {
    throw new Error("Нельзя продать больше, чем есть на складе")
  }

  const product = db.prepare(`SELECT name FROM products WHERE id = ?`).get(productId) as { name: string }
  const revenue = roundMoney(inv.sellPrice * quantity)

  db.prepare(`UPDATE inventory SET quantity = quantity - ? WHERE store_id = ? AND product_id = ?`).run(
    quantity,
    storeId,
    productId,
  )
  db.prepare(`UPDATE stores SET cash_balance = cash_balance + ? WHERE id = ?`).run(revenue, storeId)
  db.prepare(`UPDATE game_meta SET total_sales_count = total_sales_count + 1 WHERE id = 1`).run()
  recordOperation({
    storeId,
    type: "sale",
    gameDay,
    cashDelta: revenue,
    note: `Продажа: ${product.name} × ${quantity}`,
    items: [{ productId, quantity, unitPrice: inv.sellPrice }],
  })
  bumpRecentSales(storeId, productId, quantity, gameDay)
}

export function manualSale(storeId: number, productId: number, quantity: number) {
  if (quantity <= 0) throw new Error("Количество должно быть больше нуля")
  const meta = getMeta()
  const product = getDb().prepare(`SELECT * FROM products WHERE id = ?`).get(productId) as RowProduct | undefined
  if (!product) throw new Error("Товар не найден")
  assertLicensed(storeId, product)
  const tx = getDb().transaction(() => applySale(storeId, productId, quantity, meta.currentDay))
  tx()
  return getGameState()
}

function bumpRecentSales(storeId: number, productId: number, qty: number, day: number) {
  getDb()
    .prepare(
      `UPDATE adaptation_weights SET recent_sales = recent_sales + ?, updated_on_day = ? WHERE store_id = ? AND product_id = ?`,
    )
    .run(qty, day, storeId, productId)
}

export function withdrawPlayerCash(amount: number) {
  if (amount <= 0) throw new Error("Сумма вывода должна быть больше нуля")
  const db = getDb()
  const meta = getMeta()
  const store = db.prepare(`SELECT id, cash_balance FROM stores WHERE is_active = 1 ORDER BY id LIMIT 1`).get() as
    | { id: number; cash_balance: number }
    | undefined
  if (!store) throw new Error("Нет активного магазина")
  if (store.cash_balance < amount) throw new Error("В кассе магазина недостаточно средств для вывода")

  const tx = db.transaction(() => {
    db.prepare(`UPDATE stores SET cash_balance = cash_balance - ? WHERE id = ?`).run(amount, store.id)
    db.prepare(`UPDATE game_meta SET player_withdrawn = player_withdrawn + ? WHERE id = 1`).run(amount)
    recordOperation({
      storeId: store.id,
      type: "withdrawal",
      gameDay: meta.currentDay,
      cashDelta: -amount,
      playerCashDelta: amount,
      note: `Игрок забрал ${amount} ₽ из кассы`,
    })
  })
  tx()
  return getGameState()
}

function runAutomation(storeId: number, gameDay: number) {
  const db = getDb()
  const meta = getMeta()
  if (meta.businessStage === "stall") return [] as string[]

  const rules = db
    .prepare(`SELECT * FROM automation_rules WHERE store_id = ? AND enabled = 1`)
    .all(storeId) as Array<{
    id: number
    product_id: number | null
    min_quantity: number
    order_quantity: number
  }>

  const logs: string[] = []
  const store = db.prepare(`SELECT cash_balance FROM stores WHERE id = ?`).get(storeId) as { cash_balance: number }

  for (const rule of rules) {
    const targets = rule.product_id
      ? (db
          .prepare(
            `SELECT i.product_id, i.quantity, p.wholesale_price, p.retail_price, p.name
             FROM inventory i JOIN products p ON p.id = i.product_id
             WHERE i.store_id = ? AND i.product_id = ?`,
          )
          .all(storeId, rule.product_id) as Array<{
          product_id: number
          quantity: number
          wholesale_price: number
          retail_price: number
          name: string
        }>)
      : (db
          .prepare(
            `SELECT i.product_id, i.quantity, p.wholesale_price, p.retail_price, p.name
             FROM inventory i JOIN products p ON p.id = i.product_id WHERE i.store_id = ?`,
          )
          .all(storeId) as Array<{
          product_id: number
          quantity: number
          wholesale_price: number
          retail_price: number
          name: string
        }>)

    for (const t of targets) {
      if (t.quantity > rule.min_quantity) continue
      const qty = rule.order_quantity
      const cost = roundMoney(t.wholesale_price * qty)
      const freshCash = (db.prepare(`SELECT cash_balance FROM stores WHERE id = ?`).get(storeId) as {
        cash_balance: number
      }).cash_balance
      if (freshCash < cost) {
        logs.push(`Автозаказ пропущен (${t.name}): не хватает ${cost} ₽ в кассе`)
        continue
      }
      db.prepare(`UPDATE stores SET cash_balance = cash_balance - ? WHERE id = ?`).run(cost, storeId)
      db.prepare(`UPDATE inventory SET quantity = quantity + ? WHERE store_id = ? AND product_id = ?`).run(
        qty,
        storeId,
        t.product_id,
      )
      recordOperation({
        storeId,
        type: "auto_purchase",
        gameDay,
        cashDelta: -cost,
        note: `Автозаказ: ${t.name} × ${qty} (остаток был ${t.quantity})`,
        meta: { ruleId: rule.id, triggerQuantity: t.quantity },
        items: [{ productId: t.product_id, quantity: qty, unitPrice: t.wholesale_price }],
      })
      logs.push(`Автозаказ: ${t.name} +${qty} шт. (−${cost} ₽)`)
    }
  }
  void store
  return logs
}

function recalcAdaptation(gameDay: number) {
  const db = getDb()
  const rows = db
    .prepare(
      `SELECT store_id, product_id, demand_multiplier, baseline_sales, recent_sales FROM adaptation_weights`,
    )
    .all() as Array<{
    store_id: number
    product_id: number
    demand_multiplier: number
    baseline_sales: number
    recent_sales: number
  }>

  for (const row of rows) {
    const ratio = row.recent_sales / Math.max(row.baseline_sales, 1)
    const next = roundMoney(clamp(0.55 + ratio * 0.45, 0.55, 1.85))
    if (Math.abs(next - row.demand_multiplier) < 0.02) continue
    db.prepare(
      `UPDATE adaptation_weights SET demand_multiplier = ?, baseline_sales = ?, recent_sales = 0, updated_on_day = ?
       WHERE store_id = ? AND product_id = ?`,
    ).run(
      next,
      roundMoney(row.baseline_sales * 0.6 + row.recent_sales * 0.4),
      gameDay,
      row.store_id,
      row.product_id,
    )
    db.prepare(
      `INSERT INTO adaptation_log (store_id, product_id, game_day, reason, old_multiplier, new_multiplier)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).run(
      row.store_id,
      row.product_id,
      gameDay,
      `Продажи за период: ${row.recent_sales} шт., база ${row.baseline_sales.toFixed(1)}`,
      row.demand_multiplier,
      next,
    )
  }
}

export function simulateDays(days: number) {
  if (days < 1 || days > 30) throw new Error("Можно симулировать от 1 до 30 дней за раз")
  const db = getDb()
  const logs: string[] = []

  for (let d = 0; d < days; d++) {
    const meta = getMeta()
    const day = meta.currentDay
    const stores = db.prepare(`SELECT id FROM stores WHERE is_active = 1`).all() as Array<{ id: number }>
    const customers = stageCustomerBase(meta.businessStage, stores.length)

    for (const store of stores) {
      db.transaction(() => {
        const weights = db
          .prepare(
            `SELECT i.product_id as productId, a.demand_multiplier as weight
             FROM inventory i
             JOIN adaptation_weights a ON a.store_id = i.store_id AND a.product_id = i.product_id
             WHERE i.store_id = ? AND i.quantity > 0`,
          )
          .all(store.id) as Array<{ productId: number; weight: number }>

        if (!weights.length) return
        const totalWeight = weights.reduce((s, w) => s + w.weight, 0)

        for (let c = 0; c < customers; c++) {
          let pick = Math.random() * totalWeight
          let chosen = weights[0]
          for (const w of weights) {
            pick -= w.weight
            if (pick <= 0) {
              chosen = w
              break
            }
          }
          const liveQty = (
            db
              .prepare(`SELECT quantity FROM inventory WHERE store_id = ? AND product_id = ?`)
              .get(store.id, chosen.productId) as { quantity: number } | undefined
          )?.quantity
          if (!liveQty || liveQty <= 0) continue
          const qty = Math.min(liveQty, 1 + Math.floor(Math.random() * 2))
          try {
            applySale(store.id, chosen.productId, qty, day)
          } catch {
            // нет остатка — пропускаем покупателя
          }
        }
      })()

      const autoLogs = runAutomation(store.id, day)
      logs.push(...autoLogs.map((l) => `День ${day}: ${l}`))
    }

    recalcAdaptation(day)
    db.prepare(`UPDATE game_meta SET current_day = current_day + 1 WHERE id = 1`).run()
    logs.push(`Завершён игровой день ${day}`)
  }

  return { state: getGameState(), logs }
}

export function updateAutomationRule(input: {
  id: number
  enabled: boolean
  minQuantity: number
  orderQuantity: number
}) {
  const db = getDb()
  const meta = getMeta()
  if (meta.businessStage === "stall" && input.enabled) {
    throw new Error("Автозаказ доступен после перехода от ларька к магазину")
  }
  db.prepare(
    `UPDATE automation_rules SET enabled = ?, min_quantity = ?, order_quantity = ? WHERE id = ?`,
  ).run(input.enabled ? 1 : 0, input.minQuantity, input.orderQuantity, input.id)
  return getGameState()
}

export function resetAdaptation() {
  const db = getDb()
  const meta = getMeta()
  db.prepare(
    `UPDATE adaptation_weights SET demand_multiplier = 1, recent_sales = 0, updated_on_day = ?`,
  ).run(meta.currentDay)
  db.prepare(
    `INSERT INTO adaptation_log (store_id, product_id, game_day, reason, old_multiplier, new_multiplier)
     VALUES (NULL, NULL, ?, 'Сброс адаптации игроком', NULL, 1)`,
  ).run(meta.currentDay)
  return getGameState()
}

export function upgradeBusiness(action: "to_shop" | "open_store") {
  const db = getDb()
  const meta = getMeta()
  const mainStore = db
    .prepare(`SELECT * FROM stores WHERE is_active = 1 ORDER BY id LIMIT 1`)
    .get() as RowStore | undefined
  if (!mainStore) throw new Error("Нет магазина")

  if (action === "to_shop") {
    if (meta.businessStage !== "stall") throw new Error("Переход в магазин уже выполнен")
    if (meta.totalSalesCount < UPGRADE_RULES.stallToShop.minSales) {
      throw new Error(`Нужно минимум ${UPGRADE_RULES.stallToShop.minSales} продаж для расширения`)
    }
    const fee = UPGRADE_RULES.stallToShop.fee
    if (mainStore.cash_balance < fee) throw new Error(`Нужно ${fee} ₽ в кассе для открытия магазина`)

    const tx = db.transaction(() => {
      db.prepare(`UPDATE stores SET cash_balance = cash_balance - ?, kind = 'shop', name = ? WHERE id = ?`).run(
        fee,
        "Магазин «У дома»",
        mainStore.id,
      )
      db.prepare(`UPDATE game_meta SET business_stage = 'shop' WHERE id = 1`).run()
      db.prepare(`UPDATE automation_rules SET enabled = 1 WHERE store_id = ?`).run(mainStore.id)
      recordOperation({
        storeId: mainStore.id,
        type: "stage_upgrade",
        gameDay: meta.currentDay,
        cashDelta: -fee,
        note: "Расширение: ларёк → магазин",
        meta: { stage: "shop" },
      })
    })
    tx()
    return getGameState()
  }

  if (meta.businessStage === "stall") throw new Error("Сначала откройте магазин")
  const storesCount = (db.prepare(`SELECT COUNT(*) as c FROM stores WHERE is_active = 1`).get() as { c: number }).c
  if (storesCount >= UPGRADE_RULES.shopToNetwork.maxStores) throw new Error("Достигнут лимит магазинов сети")

  const cost = UPGRADE_RULES.shopToNetwork.openStoreCost
  if (mainStore.cash_balance < cost) throw new Error(`Нужно ${cost} ₽ для открытия новой точки`)

  const tx = db.transaction(() => {
    db.prepare(`UPDATE stores SET cash_balance = cash_balance - ? WHERE id = ?`).run(cost, mainStore.id)
    const name = storesCount === 1 ? "Филиал на рынке" : "Филиал у парка"
    const newId = db
      .prepare(`INSERT INTO stores (name, kind, cash_balance, opened_on_day) VALUES (?, 'branch', 0, ?)`)
      .run(name, meta.currentDay).lastInsertRowid as number

    const products = db.prepare(`SELECT id, retail_price FROM products`).all() as Array<{
      id: number
      retail_price: number
    }>
    const insertInv = db.prepare(
      `INSERT INTO inventory (store_id, product_id, quantity, sell_price) VALUES (?, ?, ?, ?)`,
    )
    const insertAdapt = db.prepare(
      `INSERT INTO adaptation_weights (store_id, product_id) VALUES (?, ?)`,
    )
    const insertRule = db.prepare(
      `INSERT INTO automation_rules (store_id, enabled, min_quantity, order_quantity) VALUES (?, 1, 8, 25)`,
    )
    for (const p of products) {
      insertInv.run(newId, p.id, 8, p.retail_price)
      insertAdapt.run(newId, p.id)
    }
    insertRule.run(newId)
    db.prepare(`INSERT INTO store_fixtures (store_id, fixture_type, slot_count) VALUES (?, 'shelf', 15), (?, 'fridge', 4)`).run(
      newId,
      newId,
    )

    if (meta.businessStage === "shop") {
      db.prepare(`UPDATE game_meta SET business_stage = 'network' WHERE id = 1`).run()
    }

    recordOperation({
      storeId: mainStore.id,
      type: "open_store",
      gameDay: meta.currentDay,
      cashDelta: -cost,
      note: `Открыта новая точка: ${name}`,
      meta: { newStoreId: newId, cost },
    })
  })
  tx()
  return getGameState()
}

export function touchSave() {
  const db = getDb()
  const exists = db.prepare(`SELECT id FROM game_meta WHERE id = 1`).get()
  if (!exists) {
    throw new Error("Сохранение недоступно: начните новую игру в меню.")
  }
  const now = new Date().toISOString()
  try {
    db.prepare(`UPDATE game_meta SET saved_at = ? WHERE id = 1`).run(now)
  } catch {
    db.exec(`ALTER TABLE game_meta ADD COLUMN saved_at TEXT`)
    db.prepare(`UPDATE game_meta SET saved_at = ? WHERE id = 1`).run(now)
  }
  return getGameState()
}

export function resetGame() {
  reseedDatabase()
  return getGameState()
}

export function purchaseProductLicense(storeId: number, productId: number) {
  const db = getDb()
  const meta = getMeta()
  const store = db.prepare(`SELECT * FROM stores WHERE id = ? AND is_active = 1`).get(storeId) as RowStore | undefined
  if (!store) throw new Error("Точка не найдена")
  const product = db.prepare(`SELECT * FROM products WHERE id = ?`).get(productId) as RowProduct | undefined
  if (!product) throw new Error("Товар не найден")
  const rule = LICENSE_BY_SKU[product.sku]
  if (!rule) throw new Error("Для этого товара лицензия не требуется")
  const exists = db
    .prepare(`SELECT 1 as ok FROM store_licenses WHERE store_id = ? AND product_id = ?`)
    .get(storeId, productId) as { ok: number } | undefined
  if (exists) throw new Error("Лицензия уже куплена")
  if (store.cash_balance < rule.cost) throw new Error(`Нужно ${rule.cost} ₽ в кассе точки`)

  const tx = db.transaction(() => {
    db.prepare(`UPDATE stores SET cash_balance = cash_balance - ? WHERE id = ?`).run(rule.cost, storeId)
    db.prepare(
      `INSERT INTO store_licenses (store_id, product_id, purchased_on_day) VALUES (?, ?, ?)`,
    ).run(storeId, productId, meta.currentDay)
    recordOperation({
      storeId,
      type: "license",
      gameDay: meta.currentDay,
      cashDelta: -rule.cost,
      note: `Лицензия: ${product.name}`,
      meta: { productId, sku: product.sku },
    })
  })
  tx()
  return getGameState()
}

export function hireEmployee(storeId: number, role: EmployeeRole) {
  const db = getDb()
  const meta = getMeta()
  const def = EMPLOYEE_DEF[role]
  const store = db.prepare(`SELECT id FROM stores WHERE id = ? AND is_active = 1`).get(storeId)
  if (!store) throw new Error("Точка не найдена")
  const count = (
    db.prepare(`SELECT COUNT(*) as c FROM employees WHERE store_id = ? AND role = ?`).get(storeId, role) as {
      c: number
    }
  ).c
  if (count >= 2) throw new Error("На этой роли уже двое сотрудников")

  const tx = db.transaction(() => {
    db.prepare(
      `INSERT INTO employees (store_id, role, hired_on_day, daily_wage) VALUES (?, ?, ?, ?)`,
    ).run(storeId, role, meta.currentDay, def.dailyWage)
    recordOperation({
      storeId,
      type: "hire",
      gameDay: meta.currentDay,
      cashDelta: 0,
      note: `Нанят: ${def.title}`,
      meta: { role },
    })
  })
  tx()
  return getGameState()
}

export function updateStoreInterior(input: { wallStyle?: WallStyle; floorStyle?: FloorStyle; doorOpen?: boolean }) {
  const db = getDb()
  const meta = getMeta()
  if (input.wallStyle) {
    db.prepare(`UPDATE game_meta SET wall_style = ? WHERE id = 1`).run(input.wallStyle)
  }
  if (input.floorStyle) {
    db.prepare(`UPDATE game_meta SET floor_style = ? WHERE id = 1`).run(input.floorStyle)
  }
  if (input.doorOpen !== undefined) {
    db.prepare(`UPDATE game_meta SET door_open = ? WHERE id = 1`).run(input.doorOpen ? 1 : 0)
  }
  void meta
  return getGameState()
}

export function closeBusinessDay(storeId: number) {
  const db = getDb()
  const meta = getMeta()
  const day = meta.currentDay
  const store = db.prepare(`SELECT id, cash_balance FROM stores WHERE id = ? AND is_active = 1`).get(storeId) as
    | { id: number; cash_balance: number }
    | undefined
  if (!store) throw new Error("Точка не найдена")

  const salesRow = db
    .prepare(
      `SELECT COALESCE(SUM(cash_delta), 0) as revenue, COUNT(*) as cnt
       FROM operations WHERE store_id = ? AND game_day = ? AND type = 'sale'`,
    )
    .get(storeId, day) as { revenue: number; cnt: number }

  const exp = DAILY_EXPENSES[meta.businessStage]
  const wages = (
    db.prepare(`SELECT COALESCE(SUM(daily_wage), 0) as w FROM employees`).get() as { w: number }
  ).w
  const totalExpenses = roundMoney(exp.rent + exp.power + wages)

  let stockerRuns = 0

  const tx = db.transaction(() => {
    if (store.cash_balance < totalExpenses) {
      throw new Error(`Не хватает денег на расходы дня (${totalExpenses} ₽)`)
    }
    db.prepare(`UPDATE stores SET cash_balance = cash_balance - ? WHERE id = ?`).run(totalExpenses, storeId)
    recordOperation({
      storeId,
      type: "daily_expense",
      gameDay: day,
      cashDelta: -totalExpenses,
      note: `Расходы дня: аренда ${exp.rent} ₽, свет ${exp.power} ₽, зарплаты ${wages} ₽`,
      meta: { rent: exp.rent, power: exp.power, wages },
    })

    const stockers = db.prepare(`SELECT COUNT(*) as c FROM employees WHERE role = 'stocker'`).get() as { c: number }
    if (stockers.c > 0) {
      for (const s of db.prepare(`SELECT id FROM stores WHERE is_active = 1`).all() as Array<{ id: number }>) {
        const logs = runAutomation(s.id, day)
        stockerRuns += logs.length
      }
    }

    recalcAdaptation(day)
    db.prepare(`UPDATE game_meta SET current_day = current_day + 1, door_open = 0 WHERE id = 1`).run()
  })
  tx()

  const report: DayCloseReport = {
    day,
    salesRevenue: roundMoney(salesRow.revenue),
    salesCount: salesRow.cnt,
    rent: exp.rent,
    power: exp.power,
    wages: roundMoney(wages),
    totalExpenses,
    net: roundMoney(salesRow.revenue - totalExpenses),
    stockerRuns,
  }

  return { state: getGameState(), report }
}
