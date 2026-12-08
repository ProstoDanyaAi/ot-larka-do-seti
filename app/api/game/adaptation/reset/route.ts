import { resetAdaptation } from "@/lib/game"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function POST() {
  try {
    return NextResponse.json(resetAdaptation())
  } catch (error) {
    const message = error instanceof Error ? error.message : "Не удалось сбросить адаптацию"
    return NextResponse.json({ error: message }, { status: 400 })
  }
}