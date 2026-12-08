import { describe, expect, it } from "vitest"

import { simMenuSnapshotsEqual, type SimMenuSnapshot } from "@/lib/mobile-sim-menu-snapshot"

const base: SimMenuSnapshot = {
  inside: true,
  deliveries: 2,
  freeShelf: 10,
  shelfCapacity: 15,
  freeWarehouse: 40,
  warehouseCapacity: 50,
  units: 100,
  shopSeconds: 30,
  timeScale: 2,
  shopOpen: true,
}

describe("simMenuSnapshotsEqual", () => {
  it("treats identical snapshots as equal", () => {
    expect(simMenuSnapshotsEqual(base, { ...base })).toBe(true)
  })

  it("treats null pairs correctly", () => {
    expect(simMenuSnapshotsEqual(null, null)).toBe(true)
    expect(simMenuSnapshotsEqual(base, null)).toBe(false)
    expect(simMenuSnapshotsEqual(null, base)).toBe(false)
  })

  it("detects field changes", () => {
    expect(simMenuSnapshotsEqual(base, { ...base, shopSeconds: 31 })).toBe(false)
    expect(simMenuSnapshotsEqual(base, { ...base, inside: false })).toBe(false)
  })
})