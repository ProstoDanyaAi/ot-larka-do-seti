import { closeBusinessDay } from "@/lib/game"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { storeId?: number }
    if (!body.storeId) {
      return NextResponse.json({ ok: false, error: "storeId обязателен" }, { status: 400 })
    }
    const result = closeBusinessDay(body.storeId)
    return NextResponse.json({ ok: true, ...result })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Не удалось закрыть день"
    return NextResponse.json({ ok: false, error: message }, { status: 400 })
  }
}