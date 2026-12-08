import { updateAutomationRule } from "@/lib/game"
import { NextResponse } from "next/server"
import { z } from "zod"

export const runtime = "nodejs"

const bodySchema = z.object({
  id: z.number().int().positive(),
  enabled: z.boolean(),
  minQuantity: z.number().int().min(0).max(500),
  orderQuantity: z.number().int().min(1).max(500),
})

export async function PATCH(request: Request) {
  try {
    const json = await request.json()
    const body = bodySchema.parse(json)
    return NextResponse.json(updateAutomationRule(body))
  } catch (error) {
    const message = error instanceof Error ? error.message : "Не удалось обновить правило"
    return NextResponse.json({ error: message }, { status: 400 })
  }
}