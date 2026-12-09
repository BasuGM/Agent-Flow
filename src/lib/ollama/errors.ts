export function describeOllamaFailure(error: unknown, model?: string): string {
  const message = error instanceof Error ? error.message : ""
  if (/model .* not found|not found/i.test(message) && model) {
    return `Model ${model} is not installed. Run ollama pull ${model}.`
  }
  if (/fetch failed|ECONNREFUSED|ENOTFOUND|network/i.test(message) || message === "") {
    return "Ollama is not running. Start it with ollama serve."
  }
  return message
}
