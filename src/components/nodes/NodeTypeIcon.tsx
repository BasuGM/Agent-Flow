import {
  ArrowLeftRight,
  FileText,
  GitBranch,
  Sparkles,
  Terminal,
  Type,
  type LucideIcon,
} from "lucide-react"
import type { NodeType } from "@/lib/schemas/workflow"

const ICONS: Record<NodeType, LucideIcon> = {
  textInput: Type,
  promptTemplate: FileText,
  aiModel: Sparkles,
  condition: GitBranch,
  textTransform: ArrowLeftRight,
  output: Terminal,
}

export function NodeTypeIcon({ type, size = 18 }: { type: NodeType; size?: number }) {
  const Icon = ICONS[type]
  return <Icon size={size} strokeWidth={1.75} aria-hidden style={{ color: "var(--node-accent)" }} />
}

export function nodeAccentStyle(type: NodeType): React.CSSProperties {
  const token = {
    textInput: "text-input",
    promptTemplate: "prompt",
    aiModel: "ai",
    condition: "condition",
    textTransform: "transform",
    output: "output",
  }[type]
  return {
    "--node-accent": `var(--node-${token})`,
    "--node-icon-bg": `var(--node-${token}-bg)`,
  } as React.CSSProperties
}
