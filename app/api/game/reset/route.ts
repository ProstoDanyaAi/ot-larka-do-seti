import { resetGame } from "@/lib/game"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function POST() {
  try {
    return NextResponse.json(resetGame())
  } catch (error) {
    const message = error instanceof Error ? error.message : "Не удалось сбросить игру"
    return NextResponse.json({ error: message }, { status: 400 })
  }
}