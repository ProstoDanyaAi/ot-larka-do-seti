"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"

import { GameApp } from "@/components/game/game-app"
import { PixelButton } from "@/components/pixel/pixel-button"
import { PixelSettingsDialog } from "@/components/pixel/pixel-settings-dialog"
import { PixelBusinessWorld, PixelHeroMerchant } from "@/components/pixel/pixel-sprites"
import {
  hasContinueSave,
  loadSettings,
  type PixelGameSettings,
} from "@/lib/game-settings"
import { STAGE_LABELS, type GameState } from "@/lib/game-types"

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  })
  let data: { error?: string; ok?: boolean } & T
  try {
    data = await res.json()
  } catch {
    throw new Error(res.ok ? "Некорректный ответ сервера" : `Ошибка ${res.status}`)
  }
  if (!res.ok) throw new Error(data.error ?? `Ошибка ${res.status}`)
  if ("ok" in data && data.ok === false) throw new Error(data.error ?? "Ошибка")
  return data as T
}

export function PixelExperience({ initialState }: { initialState: GameState }) {
  const [state, setState] = useState(initialState)
  const [settings, setSettings] = useState<PixelGameSettings>(() => loadSettings())
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [inGame, setInGame] = useState(false)
  const menuRef = useRef<HTMLElement>(null)
  const gameRef = useRef<HTMLElement>(null)

  const canContinue = useMemo(() => hasContinueSave(state), [state])
  const stageLabel = STAGE_LABELS[state.meta.businessStage]

  useEffect(() => {
    setSettings(loadSettings())
  }, [])

  const scrollTo = (ref: React.RefObject<HTMLElement | null>) => {
    ref.current?.scrollIntoView({
      behavior: settings.reducedMotion ? "auto" : "smooth",
      block: "start",
    })
  }

  const startNewGame = async () => {
    if (canContinue && !confirm("Начать новую игру? Текущий прогресс будет удалён.")) return
    const next = await api<GameState>("/api/game/reset", { method: "POST" })
    setState(next)
    setInGame(true)
    toast.message("Новая игра", { description: "Ларёк у метро ждёт первых покупателей." })
    setTimeout(() => scrollTo(gameRef), 80)
  }

  const continueGame = () => {
    setInGame(true)
    scrollTo(gameRef)
    toast.message("Продолжаем", {
      description: `День ${state.meta.currentDay} · ${stageLabel}`,
    })
  }

  const saveGame = async () => {
    try {
      const result = await api<{ ok: true; savedAt: string; state: GameState }>("/api/game/save", {
        method: "POST",
        body: "{}",
      })
      setState(result.state)
      toast.success("Сохранено", {
        description: new Date(result.savedAt).toLocaleString("ru-RU"),
      })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Не удалось сохранить")
    }
  }

  return (
    <div
      className={[
        "pixel-page",
        settings.scanlines ? "pixel-scanlines" : "",
        settings.reducedMotion ? "pixel-no-motion" : "",
      ].join(" ")}
    >
      <section className="pixel-hero-wrap relative">
        <div className="mx-auto grid w-full max-w-6xl gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div className="flex flex-col gap-5">
            <p className="font-[family-name:var(--font-pixel)] text-[0.55rem] tracking-widest text-[var(--color-pixel-blue)] uppercase">
              8-bit tycoon RPG
            </p>
            <h1 className="pixel-title text-2xl text-[var(--color-pixel-gold)] sm:text-3xl md:text-4xl">
              От ларька
              <br />
              до торговой сети
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-[var(--color-pixel-cream)]/90 md:text-base">
              Пиксельная экономическая игра: закупайте товар, обслуживайте покупателей, расширяйте
              ларёк до сети магазинов. Прогресс виден на карте города — сначала одна палатка, потом
              витрина, затем несколько точек.
            </p>
            <div className="flex flex-wrap gap-3">
              <PixelButton onClick={() => scrollTo(menuRef)}>В меню</PixelButton>
              <PixelButton variant="secondary" onClick={() => setSettingsOpen(true)}>
                Настройки
              </PixelButton>
            </div>
          </div>

          <div className="pixel-panel flex flex-col gap-4 p-4">
            <PixelBusinessWorld
              stage={state.meta.businessStage}
              storeCount={state.upgrade.storeCount}
              animate={!settings.reducedMotion}
            />
            <div className="flex items-center justify-between gap-3 border-t-4 border-black pt-3">
              <div className="flex items-center gap-3">
                <div
                  style={{
                    animation: settings.reducedMotion ? undefined : "pixel-bob 1.3s steps(2) infinite",
                  }}
                >
                  <PixelHeroMerchant />
                </div>
                <div className="text-xs leading-relaxed">
                  <p className="font-[family-name:var(--font-pixel)] text-[0.55rem] text-[var(--color-pixel-gold)]">
                    Герой: Борис-торговец
                  </p>
                  <p>
                    Этап: <strong>{stageLabel}</strong>
                  </p>
                  <p>
                    Точек: <strong>{state.upgrade.storeCount}</strong>
                  </p>
                </div>
              </div>
              <p className="pixel-scroll-hint text-[0.6rem] text-[var(--color-pixel-blue)] uppercase">
                ↓ scroll
              </p>
            </div>
          </div>
        </div>
      </section>

      <section ref={menuRef} id="menu" className="scroll-mt-4 px-4 py-16">
        <div className="mx-auto max-w-3xl">
          <div className="pixel-panel p-6 md:p-8">
            <p className="mb-2 font-[family-name:var(--font-pixel)] text-[0.55rem] text-[var(--color-pixel-blue)] uppercase">
              Главное меню
            </p>
            <h2 className="pixel-title mb-6 text-lg text-[var(--color-pixel-gold)]">Выберите действие</h2>

            <div className="grid gap-3 sm:grid-cols-2">
              <PixelButton className="w-full" onClick={() => void startNewGame()}>
                Новая игра
              </PixelButton>
              <PixelButton className="w-full" variant="secondary" disabled={!canContinue} onClick={continueGame}>
                Продолжить
              </PixelButton>
              <PixelButton className="w-full" variant="ghost" onClick={() => void saveGame()}>
                Сохранить
              </PixelButton>
              <PixelButton className="w-full" variant="ghost" onClick={() => scrollTo(menuRef)}>
                Меню
              </PixelButton>
              <PixelButton className="w-full sm:col-span-2" variant="ghost" onClick={() => setSettingsOpen(true)}>
                Настройки
              </PixelButton>
            </div>

            <div className="my-6 border-t-4 border-black" />
            <div className="grid gap-2 text-xs text-[var(--color-pixel-cream)]/85 sm:grid-cols-2">
              <p>
                Слот: <strong>авто SQLite</strong>
              </p>
              <p>
                День: <strong>{state.meta.currentDay}</strong> · Продаж:{" "}
                <strong>{state.meta.totalSalesCount}</strong>
              </p>
              <p>
                Последнее сохранение:{" "}
                <strong>
                  {state.meta.savedAt
                    ? new Date(state.meta.savedAt).toLocaleString("ru-RU")
                    : "ещё не сохраняли вручную"}
                </strong>
              </p>
              <p>
                {canContinue ? "Можно продолжить кампанию." : "Кампания не начата — жмите «Новая игра»."}
              </p>
            </div>

            {inGame ? (
              <>
                <div className="my-6 border-t-4 border-black" />
                <PixelButton className="w-full" variant="secondary" onClick={() => scrollTo(gameRef)}>
                  К игровому полю ↓
                </PixelButton>
              </>
            ) : null}
          </div>
        </div>
      </section>

      <section ref={gameRef} id="game" className="scroll-mt-2 px-4 pb-16">
        <div className="mx-auto flex max-w-6xl flex-col gap-6">
          <div className="pixel-panel overflow-hidden">
            <div className="border-b-4 border-black bg-[#1f2438] px-4 py-3">
              <p className="font-[family-name:var(--font-pixel)] text-[0.55rem] text-[var(--color-pixel-gold)] uppercase">
                Карта бизнеса · {stageLabel} · {state.upgrade.storeCount} точек
              </p>
            </div>
            <PixelBusinessWorld
              stage={state.meta.businessStage}
              storeCount={state.upgrade.storeCount}
              animate={!settings.reducedMotion && inGame}
            />
          </div>

          {inGame ? (
            <div className="pixel-game-root">
              <GameApp initialState={state} onStateChange={setState} />
            </div>
          ) : (
            <div className="pixel-panel p-8 text-center text-sm text-[var(--color-pixel-cream)]/80">
              <p className="mb-4">
                Игровое поле заблокировано. Запустите <strong>Новую игру</strong> или{" "}
                <strong>Продолжить</strong> в меню выше.
              </p>
              <PixelButton onClick={() => scrollTo(menuRef)}>Вернуться в меню</PixelButton>
            </div>
          )}
        </div>
      </section>

      <PixelSettingsDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onChange={(next) => {
          setSettings(next)
          toast.message("Настройки применены")
        }}
      />
    </div>
  )
}