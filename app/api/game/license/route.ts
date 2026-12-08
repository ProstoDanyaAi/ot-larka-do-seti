import { purchaseProductLicense } from "@/lib/game"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { storeId?: number; productId?: number }
    if (!body.storeId || !body.productId) {
      return NextResponse.json({ ok: false, error: "storeId и productId обязательны" }, { status: 400 })
    }
    return NextResponse.json({ ok: true, state: purchaseProductLicense(body.storeId, body.productId) })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Не удалось купить лицензию"
    return NextResponse.json({ ok: false, error: message }, { status: 400 })
  }
}