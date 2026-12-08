export type BusinessStage = "stall" | "shop" | "network"
export type OperationType =
  | "purchase"
  | "sale"
  | "withdrawal"
  | "auto_purchase"
  | "stage_upgrade"
  | "open_store"
  | "license"
  | "daily_expense"
  | "hire"

export type StoreRow = {
  id: number
  name: string
  kind: string
  cashBalance: number
  isActive: number
  openedOnDay: number
}

export type ProductRow = {
  id: number
  sku: string
  name: string
  category: string
  wholesalePrice: number
  retailPrice: number
}

export type InventoryRow = {
  storeId: number
  productId: number
  quantity: number
  sellPrice: number
  productName: string
  category: string
  wholesalePrice: number
}

export type AdaptationRow = {
  storeId: number
  productId: number
  demandMultiplier: number
  baselineSales: number
  recentSales: number
  updatedOnDay: number
}

export type AutomationRow = {
  id: number
  storeId: number
  productId: number | null
  enabled: number
  minQuantity: number
  orderQuantity: number
}

export type OperationRow = {
  id: number
  storeId: number
  storeName: string
  type: OperationType
  gameDay: number
  createdAt: string
  cashDelta: number
  playerCashDelta: number
  note: string | null
  metaJson: string | null
}

export type OperationItemRow = {
  operationId: number
  productId: number
  productName: string
  quantity: number
  unitPrice: number
  lineTotal: number
}

export type AdaptationLogRow = {
  id: number
  storeId: number | null
  productId: number | null
  gameDay: number
  reason: string
  oldMultiplier: number | null
  newMultiplier: number
}

export const STAGE_LABELS: Record<BusinessStage, string> = {
  stall: "Ларёк",
  shop: "Магазин",
  network: "Торговая сеть",
}

export const UPGRADE_RULES = {
  stallToShop: {
    minCash: 5000,
    fee: 5000,
    minSales: 12,
    unlocks: ["Автозаказ при низком остатке", "Расширенная витрина", "+30% покупателей"],
  },
  shopToNetwork: {
    minCash: 12000,
    openStoreCost: 10000,
    maxStores: 3,
    unlocks: ["До 3 магазинов", "Сводные отчёты по сети", "+50% покупателей"],
  },
} as const

export type LicenseRow = {
  storeId: number
  productId: number
  purchasedOnDay: number
  productName: string
  sku: string
}

export type EmployeeRow = {
  id: number
  storeId: number
  role: "cashier" | "stocker"
  hiredOnDay: number
  dailyWage: number
}

export type FixtureRow = {
  id: number
  storeId: number
  fixtureType: "shelf" | "fridge"
  slotCount: number
}

export type ShopSystems = {
  licenses: LicenseRow[]
  employees: EmployeeRow[]
  fixtures: FixtureRow[]
  interior: { wallStyle: string; floorStyle: string; doorOpen: boolean }
  economics: {
    rentPerDay: number
    powerPerDay: number
    employeeWagesPerDay: number
  }
}

export type GameState = {
  meta: {
    currentDay: number
    businessStage: BusinessStage
    playerWithdrawn: number
    totalSalesCount: number
    savedAt: string | null
  }
  shop: ShopSystems
  stores: StoreRow[]
  products: ProductRow[]
  inventory: InventoryRow[]
  adaptation: AdaptationRow[]
  automation: AutomationRow[]
  operations: OperationRow[]
  operationItems: OperationItemRow[]
  totals: {
    fromDay: number
    toDay: number
    revenue: number
    purchases: number
    withdrawals: number
    netStoreCashFlow: number
    salesCount: number
    storeCash: number
    stockValue: number
    totalAssets: number
  }
  upgrade: {
    canShop: boolean
    canNetwork: boolean
    canExpandWithinNetwork: boolean
    storeCount: number
  }
  adaptationLog: AdaptationLogRow[]
  rules: typeof UPGRADE_RULES
}

export type DayCloseReport = {
  day: number
  salesRevenue: number
  salesCount: number
  rent: number
  power: number
  wages: number
  totalExpenses: number
  net: number
  stockerRuns: number
}