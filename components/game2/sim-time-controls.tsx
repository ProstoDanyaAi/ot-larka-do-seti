"use client"

const SPEEDS = [1, 2, 4, 8] as const

export function formatShopClock(shopSeconds: number) {
  const mins = Math.floor(shopSeconds / 60)
  const secs = shopSeconds % 60
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
}

export function SimTimeControls({
  shopSeconds,
  timeScale,
  shopOpen,
  onTimeScale,
  onToggleShop,
}: {
  shopSeconds: number
  timeScale: number
  shopOpen: boolean
  onTimeScale: (n: number) => void
  onToggleShop: () => void
}) {
  const clock = formatShopClock(shopSeconds)

  return (
    <div className="sim-time-bar">
      <div className="sim-time-clock">
        <span className="sim-time-label">Время в зале</span>
        <strong>{clock}</strong>
      </div>
      <button
        type="button"
        className={shopOpen ? "game2-btn sim-door-btn" : "game2-btn game2-btn-secondary sim-door-btn"}
        onClick={onToggleShop}
        aria-label={shopOpen ? "Закрыть дверь" : "Открыть дверь"}
      >
        <span className="sim-door-label sim-door-label--long">
          {shopOpen ? "Закрыть дверь" : "Открыть дверь"}
        </span>
        <span className="sim-door-label sim-door-label--short" aria-hidden>
          {shopOpen ? "Закрыть" : "Открыть"}
        </span>
      </button>
      <div className="sim-time-speeds" role="group" aria-label="Скорость времени">
        {SPEEDS.map((s) => (
          <button
            key={s}
            type="button"
            className={timeScale === s ? "game2-btn game2-btn-secondary" : "game2-btn game2-btn-ghost"}
            onClick={() => onTimeScale(s)}
          >
            ×{s}
          </button>
        ))}
      </div>
    </div>
  )
}