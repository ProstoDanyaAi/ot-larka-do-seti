import { simulateDays } from "@/lib/game"
import { NextResponse } from "next/server"
import { z } from "zod"

export const runtime = "nodejs"

const bodySchema = z.object({
  days: z.number().int().min(1).max(30),
})

export async function POST(request: Request) {
  try {
    const json = await request.json()
    const body = bodySchema.parse(json)
    return NextResponse.json(simulateDays(body.days))
  } catch (error) {
    const message = error instanceof Error ? error.message : "Не удалось симулировать дни"
    return NextResponse.json({ error: message }, { status: 400 })
  }
}