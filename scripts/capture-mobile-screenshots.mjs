import { chromium } from "playwright"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.dirname(fileURLToPath(import.meta.url))
const outDir = path.join(root, "..", "docs", "screenshots")
const base = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000"

async function run() {
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  await page.goto(base, { waitUntil: "networkidle" })
  await page.getByRole("button", { name: "Далее" }).click()
  await page.getByRole("button", { name: "Продолжить" }).click()
  await page.waitForTimeout(400)
  await page.screenshot({ path: path.join(outDir, "08-mobile-play-street.png"), fullPage: true })
  await page.getByRole("button", { name: "Войти в ларёк" }).click()
  await page.waitForTimeout(800)
  await page.screenshot({ path: path.join(outDir, "09-mobile-shop-interior.png"), fullPage: true })
  await page.getByRole("button", { name: "Открыть меню" }).click()
  await page.waitForTimeout(300)
  await page.screenshot({ path: path.join(outDir, "10-mobile-hamburger-menu.png"), fullPage: true })
  await browser.close()
}

run().catch((e) => {
  console.error(e)
  process.exit(1)
})