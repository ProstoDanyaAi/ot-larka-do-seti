import { updateStoreInterior } from "@/lib/game"
import type { FloorStyle, WallStyle } from "@/lib/shop-catalog"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      wallStyle?: WallStyle
      floorStyle?: FloorStyle
      doorOpen?: boolean
    }
    return NextResponse.json({ ok: true, state: updateStoreInterior(body) })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Не удалось обновить интерьер"
    return NextResponse.json({ ok: false, error: message }, { status: 400 })
  }
}