import { hireEmployee } from "@/lib/game"
import type { EmployeeRole } from "@/lib/shop-catalog"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { storeId?: number; role?: EmployeeRole }
    if (!body.storeId || !body.role) {
      return NextResponse.json({ ok: false, error: "storeId и role обязательны" }, { status: 400 })
    }
    return NextResponse.json({ ok: true, state: hireEmployee(body.storeId, body.role) })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Не удалось нанять сотрудника"
    return NextResponse.json({ ok: false, error: message }, { status: 400 })
  }
}