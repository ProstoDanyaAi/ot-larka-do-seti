import { touchSave } from "@/lib/game"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function POST() {
  try {
    const state = touchSave()
    return NextResponse.json({
      ok: true,
      savedAt: state.meta.savedAt ?? new Date().toISOString(),
      state,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Не удалось сохранить"
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}