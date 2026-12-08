import { GameRoot } from "@/components/game2/game-root"
import { getGameState } from "@/lib/game"

export const dynamic = "force-dynamic"

export default function Page() {
  const initialState = getGameState()
  return <GameRoot initialState={initialState} />
}