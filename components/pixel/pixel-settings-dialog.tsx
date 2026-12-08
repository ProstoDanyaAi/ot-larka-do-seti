"use client"

import { useEffect, useState } from "react"

import {
  DEFAULT_SETTINGS,
  loadSettings,
  saveSettings,
  type PixelGameSettings,
} from "@/lib/game-settings"
import { PixelButton } from "@/components/pixel/pixel-button"

export function PixelSettingsDialog({
  open,
  onClose,
  onChange,
}: {
  open: boolean
  onClose: () => void
  onChange: (settings: PixelGameSettings) => void
}) {
  const [settings, setSettings] = useState<PixelGameSettings>(DEFAULT_SETTINGS)

  useEffect(() => {
    if (open) setSettings(loadSettings())
  }, [open])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4">
      <div className="pixel-panel w-full max-w-md p-6">
        <h2 className="pixel-title mb-4 text-sm text-[var(--color-pixel-gold)]">Настройки</h2>
        <div className="flex flex-col gap-4 text-sm">
          <SettingToggle
            label="Звуковые эффекты"
            checked={settings.sfx}
            onChange={(sfx) => setSettings((s) => ({ ...s, sfx }))}
          />
          <SettingToggle
            label="Фоновая музыка (заглушка)"
            checked={settings.music}
            onChange={(music) => setSettings((s) => ({ ...s, music }))}
          />
          <SettingToggle
            label="CRT-линии"
            checked={settings.scanlines}
            onChange={(scanlines) => setSettings((s) => ({ ...s, scanlines }))}
          />
          <SettingToggle
            label="Меньше анимаций"
            checked={settings.reducedMotion}
            onChange={(reducedMotion) => setSettings((s) => ({ ...s, reducedMotion }))}
          />
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <PixelButton
            onClick={() => {
              saveSettings(settings)
              onChange(settings)
              onClose()
            }}
          >
            Сохранить
          </PixelButton>
          <PixelButton variant="ghost" onClick={onClose}>
            Закрыть
          </PixelButton>
        </div>
      </div>
    </div>
  )
}

function SettingToggle({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 border-2 border-black bg-[#1f2438] p-3">
      <span>{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="size-5 accent-[var(--color-pixel-gold)]"
      />
    </label>
  )
}