import { connection } from "next/server"
import { describeOllamaFailure } from "@/lib/ollama/errors"

export async function GET() {
  await connection()
  try {
    const response = await fetch("http://127.0.0.1:11434/api/tags", { cache: "no-store" })
    if (!response.ok) {
      return Response.json(
        { error: "Ollama is not running. Start it with ollama serve.", models: [] },
        { status: 503 },
      )
    }
    const payload = (await response.json()) as { models?: { name: string; size?: number }[] }
    return Response.json({
      models: (payload.models ?? []).map((model) => ({ name: model.name, size: model.size })),
    })
  } catch (error) {
    return Response.json(
      { error: describeOllamaFailure(error), models: [] },
      { status: 503 },
    )
  }
}
