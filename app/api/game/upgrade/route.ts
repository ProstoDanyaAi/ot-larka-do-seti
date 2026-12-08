import { upgradeBusiness } from "@/lib/game"
import { NextResponse } from "next/server"
import { z } from "zod"

export const runtime = "nodejs"

const bodySchema = z.object({
  action: z.enum(["to_shop", "open_store"]),
})

export async function POST(request: Request) {
  try {
    const json = await request.json()
    const body = bodySchema.parse(json)
    return NextResponse.json(upgradeBusiness(body.action))
  } catch (error) {
    const message = error instanceof Error ? error.message : "Не удалось выполнить развитие"
    return NextResponse.json({ error: message }, { status: 400 })
  }
}