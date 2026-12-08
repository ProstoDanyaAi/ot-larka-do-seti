"use client"

import { STAGE_LABELS, type GameState } from "@/lib/game-types"
import { formatMoney } from "@/lib/format"
import { cn } from "cn"

import {
  GameHamburgerButton,
  MobileGameMenuDrawer,
} from "@/components/game2/mobile-game-menu"
import { MobileSimMenuPanel } from "@/components/game2/mobile-sim-menu-panel"
import { useWideLayout } from "@/components/game2/sim-collapsible-head"
import type { PlayTab } from "@/components/game2/play-screen"
import { useState, type ReactNode } from "react"

type TabItem = { id: PlayTab; label: string; help: string }

export function GameHud({
  state,
  mobileMenu,
}: {
  state: GameState
  mobileMenu?: {
    tabs: TabItem[]
    onTab: (tab: PlayTab) => void
    activeTab: PlayTab
    onSave: () => void
    onMainMenu: () => void
    busy: boolean
    panelOpen: boolean
  }
}) {
  const stage = STAGE_LABELS[state.meta.businessStage]
  const wide = useWideLayout()
  const [menuOpen, setMenuOpen] = useState(false)

  const blocks = (
    <>
      <div className="game2-hud-block">
        <span className="game2-hud-label">День</span>
        <strong>{state.meta.currentDay}</strong>
      </div>
      <div className="game2-hud-block">
        <span className="game2-hud-label">Этап</span>
        <strong>{stage}</strong>
      </div>
      <div className="game2-hud-block">
        <span className="game2-hud-label">Касса</span>
        <strong>{formatMoney(state.totals.storeCash)}</strong>
      </div>
      <div className="game2-hud-block">
        <span className="game2-hud-label">Ваши деньги</span>
        <strong>{formatMoney(state.meta.playerWithdrawn)}</strong>
      </div>
      <div className="game2-hud-block">
        <span className="game2-hud-label">Точек</span>
        <strong>{state.upgrade.storeCount}</strong>
      </div>
    </>
  )

  if (wide) {
    return <header className="game2-hud">{blocks}</header>
  }

  return (
    <MobileHudBar
      state={state}
      blocks={blocks}
      menuOpen={menuOpen}
      setMenuOpen={setMenuOpen}
      mobileMenu={mobileMenu}
    />
  )
}

function MobileHudBar({
  state,
  blocks,
  menuOpen,
  setMenuOpen,
  mobileMenu,
}: {
  state: GameState
  blocks: ReactNode
  menuOpen: boolean
  setMenuOpen: (v: boolean) => void
  mobileMenu?: GameHudProps["mobileMenu"]
}) {
  const close = () => setMenuOpen(false)

  return (
    <>
      <header className={cn("game2-hud", "game2-hud--mobile-bar")}>
        <GameHamburgerButton open={menuOpen} onClick={() => setMenuOpen(!menuOpen)} />
        <span className="game2-hud-compact-main">
          День {state.meta.currentDay} · {formatMoney(state.totals.storeCash)}
        </span>
      </header>

      <MobileGameMenuDrawer open={menuOpen} onClose={close} title="Меню">
        <section className="game2-mobile-menu-section">
          <h3 className="game2-mobile-menu-section-title">Сводка</h3>
          <div className="game2-hud game2-hud-flyout">{blocks}</div>
        </section>

        <section className="game2-mobile-menu-section">
          <h3 className="game2-mobile-menu-section-title">Зал</h3>
          <div className="game2-mobile-menu-sim">
            <MobileSimMenuPanel />
          </div>
        </section>

        {mobileMenu && !mobileMenu.panelOpen ? (
          <section className="game2-mobile-menu-section">
            <h3 className="game2-mobile-menu-section-title">Разделы</h3>
            <nav className="game2-mobile-menu-nav" aria-label="Разделы магазина">
              {mobileMenu.tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={cn(
                    "game2-mobile-menu-link",
                    mobileMenu.activeTab === t.id && "game2-mobile-menu-link-active",
                  )}
                  title={t.help}
                  onClick={() => {
                    mobileMenu.onTab(t.id)
                    close()
                  }}
                >
                  {t.label}
                </button>
              ))}
            </nav>
          </section>
        ) : null}

        {mobileMenu ? (
          <section className="game2-mobile-menu-section game2-mobile-menu-actions">
            <button
              type="button"
              className="game2-btn"
              disabled={mobileMenu.busy}
              onClick={() => {
                mobileMenu.onSave()
                close()
              }}
            >
              Сохранить
            </button>
            <button
              type="button"
              className="game2-btn game2-btn-secondary"
              onClick={() => {
                mobileMenu.onMainMenu()
                close()
              }}
            >
              В главное меню
            </button>
          </section>
        ) : null}
      </MobileGameMenuDrawer>
    </>
  )
}

type GameHudProps = Parameters<typeof GameHud>[0]