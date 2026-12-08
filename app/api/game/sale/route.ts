import { manualSale } from "@/lib/game"
import { NextResponse } from "next/server"
import { z } from "zod"

export const runtime = "nodejs"

const bodySchema = z.object({
  storeId: z.number().int().positive(),
  productId: z.number().int().positive(),
  quantity: z.number().int().positive(),
})

export async function POST(request: Request) {
  try {
    const json = await request.json()
    const body = bodySchema.parse(json)
    return NextResponse.json(manualSale(body.storeId, body.productId, body.quantity))
  } catch (error) {
    const message = error instanceof Error ? error.message : "Не удалось провести продажу"
    return NextResponse.json({ error: message }, { status: 400 })
  }
}