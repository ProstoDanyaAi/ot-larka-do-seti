"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"

import type { SimMenuSnapshot } from "@/lib/mobile-sim-menu-snapshot"
import { simMenuSnapshotsEqual } from "@/lib/mobile-sim-menu-snapshot"
import { cn } from "cn"

export type SimMenuTimeActions = {
  onTimeScale: (n: number) => void
  onToggleShop: () => void
}

type Ctx = {
  simSnapshot: SimMenuSnapshot | null
  simTimeActions: SimMenuTimeActions | null
  setSimRegistration: (snapshot: SimMenuSnapshot | null, actions: SimMenuTimeActions | null) => void
}

const MobileGameMenuContext = createContext<Ctx | null>(null)

export function MobileGameMenuProvider({ children }: { children: ReactNode }) {
  const [simSnapshot, setSimSnapshot] = useState<SimMenuSnapshot | null>(null)
  const actionsRef = useRef<SimMenuTimeActions | null>(null)
  const [actionsVersion, setActionsVersion] = useState(0)

  const setSimRegistration = useCallback((snapshot: SimMenuSnapshot | null, actions: SimMenuTimeActions | null) => {
    setSimSnapshot((prev) => {
      if (simMenuSnapshotsEqual(prev, snapshot)) return prev
      return snapshot
    })
    const prevActions = actionsRef.current
    const actionsChanged =
      prevActions?.onTimeScale !== actions?.onTimeScale || prevActions?.onToggleShop !== actions?.onToggleShop
    if (actionsChanged) {
      actionsRef.current = actions
      setActionsVersion((v) => v + 1)
    } else if (!actions && prevActions) {
      actionsRef.current = null
      setActionsVersion((v) => v + 1)
    }
  }, [])

  const value = useMemo<Ctx>(
    () => ({
      simSnapshot,
      simTimeActions: actionsRef.current,
      setSimRegistration,
    }),
    [simSnapshot, actionsVersion, setSimRegistration],
  )

  return <MobileGameMenuContext.Provider value={value}>{children}</MobileGameMenuContext.Provider>
}

export function useMobileGameMenu() {
  const ctx = useContext(MobileGameMenuContext)
  if (!ctx) throw new Error("useMobileGameMenu outside provider")
  return ctx
}

export function useRegisterMobileSimMenu(snapshot: SimMenuSnapshot | null, actions: SimMenuTimeActions | null) {
  const setSimRegistration = useContext(MobileGameMenuContext)?.setSimRegistration
  useEffect(() => {
    if (!setSimRegistration) return
    setSimRegistration(snapshot, actions)
    return () => setSimRegistration(null, null)
  }, [setSimRegistration, snapshot, actions])
}

export function GameHamburgerButton({
  open,
  onClick,
  className,
}: {
  open: boolean
  onClick: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      className={cn("game2-hamburger", open && "game2-hamburger-open", className)}
      aria-expanded={open}
      aria-controls="game2-mobile-menu"
      aria-label={open ? "Закрыть меню" : "Открыть меню"}
      onClick={onClick}
    >
      <span className="game2-hamburger-lines" aria-hidden>
        <span />
        <span />
        <span />
      </span>
    </button>
  )
}

export function MobileGameMenuDrawer({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
}) {
  const titleId = useId()

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="game2-mobile-menu-root">
      <button type="button" className="game2-mobile-menu-backdrop" aria-label="Закрыть меню" onClick={onClose} />
      <aside
        id="game2-mobile-menu"
        className="game2-mobile-menu-drawer"
        role="dialog"
        aria-modal
        aria-labelledby={titleId}
      >
        <div className="game2-mobile-menu-head">
          <h2 id={titleId} className="game2-mobile-menu-title">
            {title}
          </h2>
          <button type="button" className="game2-mobile-menu-close game2-btn game2-btn-ghost" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="game2-mobile-menu-body">{children}</div>
      </aside>
    </div>
  )
}