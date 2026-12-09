"use client"

import { useMemo, useState } from "react"
import { NodeLibraryItem } from "@/components/nodes/NodeLibraryItem"
import { SearchInput } from "@/components/ui/states"
import { NODE_CATALOG, NODE_CATEGORIES } from "@/lib/node-catalog"
import type { NodeType } from "@/lib/schemas/workflow"

export function NodeLibrary({ onAdd }: { onAdd: (type: NodeType) => void }) {
  const [query, setQuery] = useState("")
  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return NODE_CATEGORIES.map((category) => ({
      category,
      items: (Object.keys(NODE_CATALOG) as NodeType[]).filter((type) => {
        const meta = NODE_CATALOG[type]
        if (meta.category !== category) return false
        if (!needle) return true
        return `${meta.title} ${meta.description}`.toLowerCase().includes(needle)
      }),
    })).filter((group) => group.items.length > 0)
  }, [query])

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-border p-3">
        <SearchInput value={query} onChange={setQuery} placeholder="Search nodes" label="Search nodes" />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {groups.map((group) => (
          <section key={group.category} className="mb-3">
            <h2 className="px-2 py-1 text-[12px] leading-4 font-medium tracking-[0.01em] text-foreground-muted">
              {group.category}
            </h2>
            <div className="flex flex-col gap-1">
              {group.items.map((type) => (
                <NodeLibraryItem key={type} type={type} onAdd={onAdd} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
