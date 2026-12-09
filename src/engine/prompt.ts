export function substituteVariables(template: string, input: string): string {
  return template.replace(/\{\{\s*input\s*\}\}/g, input)
}
