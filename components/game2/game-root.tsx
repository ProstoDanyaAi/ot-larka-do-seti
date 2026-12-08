"use client"

import { useEffect, useState } from "react"

import { PlayScreen } from "@/components/game2/play-screen"
import { useGameSession } from "@/components/game2/use-game-session"
import type { GameState } from "@/lib/game-types"

type Scene = "intro" | "menu" | "help" | "play"

export function GameRoot({ initialState }: { initialState: GameState }) {
  const session = useGameSession(initialState)
  const [scene, setScene] = useState<Scene>("intro")

  useEffect(() => {
    void session.actions.refresh()
  }, [])

  const startPlay = () => setScene("play")

  if (scene === "play") {
    return <PlayScreen session={session} onMenu={() => setScene("menu")} />
  }

  return (
    <div className="game2-shell">
      <div className="game2-card">
        {scene === "intro" ? (
          <Intro onNext={() => setScene("menu")} />
        ) : null}
        {scene === "menu" ? (
          <Menu
            canContinue={session.canContinue}
            savedAt={session.state.meta.savedAt}
            busy={session.busy}
            onPlay={startPlay}
            onContinue={startPlay}
            onNew={async () => {
              await session.actions.newGame()
              startPlay()
            }}
            onSave={() => void session.actions.save()}
            onHelp={() => setScene("help")}
          />
        ) : null}
        {scene === "help" ? <Help onBack={() => setScene("menu")} onPlay={startPlay} /> : null}
      </div>
    </div>
  )
}

function Intro({ onNext }: { onNext: () => void }) {
  return (
    <div className="game2-screen">
      <p className="game2-kicker">2D экономический симулятор</p>
      <h1 className="game2-title">От ларька до торговой сети</h1>
      <p className="game2-lead">
        Вы — владелец маленькой точки. Покупаете товар, обслуживаете клиентов, копите на расширение и
        открываете сеть магазинов. Всё на одном экране: зал слева, действия справа.
      </p>
      <ul className="game2-bullets">
        <li>День — пустить покупателей у двери</li>
        <li>Касса — выручка и личный вывод</li>
        <li>Склад — закупки и остатки с иконками товаров</li>
        <li>Рост — ларёк → магазин → филиалы</li>
      </ul>
      <button type="button" className="game2-btn game2-btn-large" onClick={onNext}>
        Далее
      </button>
    </div>
  )
}

function Menu({
  canContinue,
  savedAt,
  busy,
  onPlay,
  onContinue,
  onNew,
  onSave,
  onHelp,
}: {
  canContinue: boolean
  savedAt: string | null
  busy: boolean
  onPlay: () => void
  onContinue: () => void
  onNew: () => void
  onSave: () => void
  onHelp: () => void
}) {
  return (
    <div className="game2-screen">
      <h2 className="game2-title-sm">Главное меню</h2>
      <div className="game2-menu-grid">
        <button type="button" className="game2-btn game2-btn-large" disabled={!canContinue || busy} onClick={onContinue}>
          Продолжить
        </button>
        <button type="button" className="game2-btn game2-btn-large game2-btn-secondary" disabled={busy} onClick={onNew}>
          Новая игра
        </button>
        <button type="button" className="game2-btn" disabled={busy} onClick={onSave}>
          Сохранить
        </button>
        <button type="button" className="game2-btn game2-btn-ghost" onClick={onHelp}>
          Как играть
        </button>
        <button type="button" className="game2-btn game2-btn-ghost" onClick={onPlay}>
          В игру без сброса
        </button>
      </div>
      <p className="game2-hint">
        {canContinue
          ? savedAt
            ? `Можно продолжить · сохранение ${new Date(savedAt).toLocaleString("ru-RU")}`
            : "Есть прогресс — можно продолжить."
          : "Прогресса нет — начните новую игру."}
      </p>
    </div>
  )
}

function Help({ onBack, onPlay }: { onBack: () => void; onPlay: () => void }) {
  return (
    <div className="game2-screen">
      <h2 className="game2-title-sm">Как играть</h2>
      <ol className="game2-steps">
        <li>Выберите товар в правой панели или на полке.</li>
        <li>Вкладка «Склад» — закупка. «Касса» — продажа и вывод денег.</li>
        <li>«День» — симуляция покупателей (1–30 дней за раз).</li>
        <li>Следите за остатками: игра предупредит, если товар заканчивается.</li>
        <li>«Рост» — откройте магазин и филиалы, когда хватит денег и продаж.</li>
        <li>«Сохранить» в меню или в игре — метка времени в базе SQLite.</li>
      </ol>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="game2-btn" onClick={onPlay}>
          Начать играть
        </button>
        <button type="button" className="game2-btn game2-btn-ghost" onClick={onBack}>
          Назад
        </button>
      </div>
    </div>
  )
}