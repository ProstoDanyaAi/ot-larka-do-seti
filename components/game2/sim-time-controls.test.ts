import { describe, expect, it } from "vitest"

import { formatShopClock } from "@/components/game2/sim-time-controls"

describe("formatShopClock", () => {
  it("formats zero", () => {
    expect(formatShopClock(0)).toBe("00:00")
  })

  it("formats minutes and seconds", () => {
    expect(formatShopClock(125)).toBe("02:05")
  })
})