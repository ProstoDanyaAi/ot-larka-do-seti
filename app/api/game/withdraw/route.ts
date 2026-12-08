import { withdrawPlayerCash } from "@/lib/game"
import { NextResponse } from "next/server"
import { z } from "zod"

export const runtime = "nodejs"

const bodySchema = z.object({
  amount: z.number().positive(),
})

export async function POST(request: Request) {
  try {
    const json = await request.json()
    const body = bodySchema.parse(json)
    return NextResponse.json(withdrawPlayerCash(body.amount))
  } catch (error) {
    const message = error instanceof Error ? error.message : "Не удалось вывести средства"
    return NextResponse.json({ error: message }, { status: 400 })
  }
}