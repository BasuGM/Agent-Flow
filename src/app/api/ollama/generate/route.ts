import { z } from "zod"
import { describeOllamaFailure } from "@/lib/ollama/errors"

const requestSchema = z.object({
  model: z.string().min(1),
  system: z.string(),
  prompt: z.string(),
  temperature: z.number().min(0).max(2),
  maxTokens: z.number().int().positive().max(4096),
  contextLength: z.number().int().positive().max(8192),
})

export async function POST(request: Request) {
  const json = await request.json().catch(() => null)
  const parsed = requestSchema.safeParse(json)
  if (!parsed.success) {
    return Response.json({ error: "The model request is missing required fields." }, { status: 400 })
  }

  const body = parsed.data
  let upstream: Response
  try {
    upstream = await fetch("http://127.0.0.1:11434/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: request.signal,
      body: JSON.stringify({
        model: body.model,
        system: body.system,
        prompt: body.prompt,
        stream: true,
        think: false,
        options: {
          temperature: body.temperature,
          num_ctx: body.contextLength,
          num_predict: body.maxTokens,
        },
      }),
    })
  } catch (error) {
    if (request.signal.aborted) return new Response(null, { status: 499 })
    return Response.json({ error: describeOllamaFailure(error, body.model) }, { status: 503 })
  }

  if (!upstream.ok || !upstream.body) {
    const text = await upstream.text().catch(() => "")
    let message = text
    try {
      const payload = JSON.parse(text) as { error?: string }
      message = payload.error ?? text
    } catch {
      message = text
    }
    return Response.json(
      { error: describeOllamaFailure(new Error(message), body.model) },
      { status: upstream.status || 502 },
    )
  }

  const reader = upstream.body.getReader()
  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (request.signal.aborted) {
        await reader.cancel()
        controller.close()
        return
      }
      try {
        const { done, value } = await reader.read()
        if (done) {
          controller.close()
          return
        }
        if (value) controller.enqueue(value)
      } catch (error) {
        if (request.signal.aborted) {
          controller.close()
          return
        }
        controller.error(error)
      }
    },
    cancel() {
      return reader.cancel()
    },
  })

  const abortUpstream = () => {
    void reader.cancel()
  }
  request.signal.addEventListener("abort", abortUpstream, { once: true })

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson",
      "Cache-Control": "no-store",
    },
  })
}
