import Database from "better-sqlite3"
import fs from "node:fs"
import path from "node:path"

const DATA_DIR = path.join(process.cwd(), "data")
const DB_PATH = path.join(DATA_DIR, "game.db")

let db: Database.Database | undefined

export function getDb(): Database.Database {
  if (db) return db
  fs.mkdirSync(DATA_DIR, { recursive: true })
  db = new Database(DB_PATH)
  db.pragma("journal_mode = WAL")
  db.pragma("foreign_keys = ON")
  migrate(db)
  return db
}

function migrate(database: Database.Database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS game_meta (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      current_day INTEGER NOT NULL DEFAULT 1,
      business_stage TEXT NOT NULL DEFAULT 'stall',
      player_withdrawn REAL NOT NULL DEFAULT 0,
      total_sales_count INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS stores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      kind TEXT NOT NULL,
      cash_balance REAL NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      opened_on_day INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sku TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      wholesale_price REAL NOT NULL,
      retail_price REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS inventory (
      store_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 0,
      sell_price REAL NOT NULL,
      PRIMARY KEY (store_id, product_id),
      FOREIGN KEY (store_id) REFERENCES stores(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS operations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      store_id INTEGER NOT NULL,
      type TEXT NOT NULL,
      game_day INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      cash_delta REAL NOT NULL DEFAULT 0,
      player_cash_delta REAL NOT NULL DEFAULT 0,
      note TEXT,
      meta_json TEXT,
      FOREIGN KEY (store_id) REFERENCES stores(id)
    );

    CREATE TABLE IF NOT EXISTS operation_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      operation_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price REAL NOT NULL,
      line_total REAL NOT NULL,
      FOREIGN KEY (operation_id) REFERENCES operations(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS automation_rules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      store_id INTEGER NOT NULL,
      product_id INTEGER,
      enabled INTEGER NOT NULL DEFAULT 1,
      min_quantity INTEGER NOT NULL DEFAULT 5,
      order_quantity INTEGER NOT NULL DEFAULT 20,
      FOREIGN KEY (store_id) REFERENCES stores(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS adaptation_weights (
      store_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      demand_multiplier REAL NOT NULL DEFAULT 1,
      baseline_sales REAL NOT NULL DEFAULT 4,
      recent_sales INTEGER NOT NULL DEFAULT 0,
      updated_on_day INTEGER NOT NULL DEFAULT 1,
      PRIMARY KEY (store_id, product_id),
      FOREIGN KEY (store_id) REFERENCES stores(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS adaptation_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      store_id INTEGER,
      product_id INTEGER,
      game_day INTEGER NOT NULL,
      reason TEXT NOT NULL,
      old_multiplier REAL,
      new_multiplier REAL NOT NULL
    );
  `)

  const columns = database.prepare(`PRAGMA table_info(game_meta)`).all() as Array<{ name: string }>
  if (!columns.some((c) => c.name === "saved_at")) {
    database.exec(`ALTER TABLE game_meta ADD COLUMN saved_at TEXT`)
  }
  if (!columns.some((c) => c.name === "wall_style")) {
    database.exec(`ALTER TABLE game_meta ADD COLUMN wall_style TEXT NOT NULL DEFAULT 'mint'`)
  }
  if (!columns.some((c) => c.name === "floor_style")) {
    database.exec(`ALTER TABLE game_meta ADD COLUMN floor_style TEXT NOT NULL DEFAULT 'tile'`)
  }
  if (!columns.some((c) => c.name === "door_open")) {
    database.exec(`ALTER TABLE game_meta ADD COLUMN door_open INTEGER NOT NULL DEFAULT 1`)
  }

  database.exec(`
    CREATE TABLE IF NOT EXISTS store_licenses (
      store_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      purchased_on_day INTEGER NOT NULL,
      PRIMARY KEY (store_id, product_id),
      FOREIGN KEY (store_id) REFERENCES stores(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS employees (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      store_id INTEGER NOT NULL,
      role TEXT NOT NULL,
      hired_on_day INTEGER NOT NULL,
      daily_wage REAL NOT NULL,
      FOREIGN KEY (store_id) REFERENCES stores(id)
    );

    CREATE TABLE IF NOT EXISTS store_fixtures (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      store_id INTEGER NOT NULL,
      fixture_type TEXT NOT NULL,
      slot_count INTEGER NOT NULL,
      FOREIGN KEY (store_id) REFERENCES stores(id)
    );
  `)

  const meta = database.prepare("SELECT id FROM game_meta WHERE id = 1").get()
  if (!meta) seedDatabase(database)
  else ensureFixtures(database)
}

function ensureFixtures(database: Database.Database) {
  const stores = database.prepare(`SELECT id FROM stores WHERE is_active = 1`).all() as Array<{ id: number }>
  for (const s of stores) {
    const count = (
      database.prepare(`SELECT COUNT(*) as c FROM store_fixtures WHERE store_id = ?`).get(s.id) as { c: number }
    ).c
    if (count === 0) seedFixtures(database, s.id)
  }
}

function seedFixtures(database: Database.Database, storeId: number) {
  database
    .prepare(`INSERT INTO store_fixtures (store_id, fixture_type, slot_count) VALUES (?, 'shelf', 15), (?, 'fridge', 4)`)
    .run(storeId, storeId)
}

export function reseedDatabase() {
  const database = getDb()
  database.exec(`
    DELETE FROM adaptation_log;
    DELETE FROM operation_items;
    DELETE FROM operations;
    DELETE FROM employees;
    DELETE FROM store_licenses;
    DELETE FROM store_fixtures;
    DELETE FROM automation_rules;
    DELETE FROM adaptation_weights;
    DELETE FROM inventory;
    DELETE FROM products;
    DELETE FROM stores;
    DELETE FROM game_meta;
  `)
  seedDatabase(database)
}

function seedDatabase(database: Database.Database) {
  const tx = database.transaction(() => {
    database
      .prepare(
        `INSERT INTO game_meta (id, current_day, business_stage, player_withdrawn, total_sales_count)
         VALUES (1, 1, 'stall', 0, 0)`,
      )
      .run()

    const insertStore = database.prepare(
      `INSERT INTO stores (name, kind, cash_balance, opened_on_day) VALUES (?, ?, ?, 1)`,
    )
    const storeId = insertStore.run("Ларёк у метро", "stall", 3500).lastInsertRowid as number

    const products = [
      ["milk-1", "Молоко 2.5%", "Молочные", 45, 79],
      ["bread-r", "Хлеб ржаной", "Выпечка", 28, 52],
      ["water-05", "Вода 0.5 л", "Напитки", 18, 35],
      ["apple-k", "Яблоки кг", "Фрукты", 60, 110],
      ["chips-s", "Чипсы 150 г", "Снеки", 42, 89],
      ["coffee-i", "Кофе молотый", "Бакалея", 120, 199],
      ["juice-1", "Сок 1 л", "Напитки", 55, 99],
      ["yogurt-n", "Йогурт", "Молочные", 35, 65],
    ] as const

    const insertProduct = database.prepare(
      `INSERT INTO products (sku, name, category, wholesale_price, retail_price) VALUES (?, ?, ?, ?, ?)`,
    )
    const productIds: number[] = []
    for (const p of products) {
      const r = insertProduct.run(...p)
      productIds.push(r.lastInsertRowid as number)
    }

    const insertInv = database.prepare(
      `INSERT INTO inventory (store_id, product_id, quantity, sell_price) VALUES (?, ?, ?, ?)`,
    )
    const insertAdapt = database.prepare(
      `INSERT INTO adaptation_weights (store_id, product_id, demand_multiplier, baseline_sales, recent_sales, updated_on_day)
       VALUES (?, ?, 1, 4, 0, 1)`,
    )

    const starterQty = [12, 20, 24, 15, 10, 0, 0, 16]
    productIds.forEach((pid, i) => {
      const retail = products[i][4]
      insertInv.run(storeId, pid, starterQty[i], retail)
      insertAdapt.run(storeId, pid)
    })

    database
      .prepare(
        `INSERT INTO automation_rules (store_id, product_id, enabled, min_quantity, order_quantity)
         VALUES (?, NULL, 0, 8, 25)`,
      )
      .run(storeId)

    seedFixtures(database, storeId)
  })
  tx()
}