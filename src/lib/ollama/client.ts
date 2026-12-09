import type { HandlerResult, LocalAiRequest } from "@/engine/handlers"

export interface OllamaModel {
  name: string
  size?: number
}

export interface OllamaHealth {
  ok: boolean
  models: OllamaModel[]
  error?: { code: string; message: string; hint: string }
}

export async function fetchOllamaHealth(signal?: AbortSignal): Promise<OllamaHealth> {
  const response = await fetch("/api/ollama/health", { signal, cache: "no-store" })
  if (!response.ok) {
    return {
      ok: false,
      models: [],
      error: {
        code: "unavailable",
        message: "Ollama is not running.",
        hint: "Start it with ollama serve.",
      },
    }
  }
  return response.json() as Promise<OllamaHealth>
}

export async function streamGenerate(
  request: LocalAiRequest,
  signal: AbortSignal,
  onDelta: (text: string) => void,
): Promise<HandlerResult> {
  const response = await fetch("/api/ollama/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
    signal,
  })
  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { error?: string } | null
    throw new Error(payload?.error ?? "The local model request failed.")
  }
  if (!response.body) throw new Error("The local model returned an empty response.")

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ""
  let text = ""
  let tokenUsage: HandlerResult["tokenUsage"]
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split("\n")
    buffer = lines.pop() ?? ""
    for (const line of lines) {
      if (!line.trim()) continue
      const payload = JSON.parse(line) as {
        response?: string
        error?: string
        done?: boolean
        prompt_eval_count?: number
        eval_count?: number
      }
      if (payload.error) throw new Error(payload.error)
      if (payload.response) {
        text += payload.response
        onDelta(text)
      }
      if (payload.done) {
        tokenUsage = {
          prompt: payload.prompt_eval_count,
          completion: payload.eval_count,
        }
      }
    }
  }
  return { text, tokenUsage }
}
