function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
}

function renderInline(value: string): string {
  return value
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
}

export function renderMarkdown(source: string): string {
  const escaped = escapeHtml(source).replace(/\r\n/g, "\n")
  const blocks = escaped.split(/\n{2,}/)
  const html = blocks
    .map((block) => {
      if (block.startsWith("```")) {
        const code = block.replace(/^```[^\n]*\n?/, "").replace(/```$/, "")
        return `<pre><code>${code.trim()}</code></pre>`
      }
      const lines = block.split("\n")
      if (lines.every((line) => line.startsWith("- "))) {
        return `<ul>${lines.map((line) => `<li>${renderInline(line.slice(2))}</li>`).join("")}</ul>`
      }
      if (lines[0]?.startsWith("# ")) {
        return `<p><strong>${renderInline(lines[0].slice(2))}</strong></p>`
      }
      return `<p>${lines.map((line) => renderInline(line)).join("<br />")}</p>`
    })
    .join("")
  return html
}
