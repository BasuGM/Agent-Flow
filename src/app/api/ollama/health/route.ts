import { connection } from "next/server"
import { describeOllamaFailure } from "@/lib/ollama/errors"

const OLLAMA_TAGS = "http://127.0.0.1:11434/api/tags"

export async function GET() {
  await connection()
  try {
    const response = await fetch(OLLAMA_TAGS, { cache: "no-store" })
    if (!response.ok) {
      return Response.json({
        ok: false,
        models: [],
        error: {
          code: "unavailable",
          message: "Ollama is not running.",
          hint: "Start it with ollama serve.",
        },
      })
    }
    const payload = (await response.json()) as {
      models?: { name: string; size?: number }[]
    }
    return Response.json({
      ok: true,
      models: (payload.models ?? []).map((model) => ({ name: model.name, size: model.size })),
    })
  } catch (error) {
    return Response.json({
      ok: false,
      models: [],
      error: {
        code: "unavailable",
        message: describeOllamaFailure(error),
        hint: "Start it with ollama serve.",
      },
    })
  }
}
