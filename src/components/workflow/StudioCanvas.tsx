"use client"

import { createContext, useContext, useEffect, useMemo, useState } from "react"
import {
  Background,
  BackgroundVariant,
  Handle,
  MiniMap,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
  type Node,
  type NodeProps,
  type OnConnect,
  type OnNodeDrag,
  type OnNodesChange,
} from "@xyflow/react"
import "@xyflow/react/dist/style.css"
import { canConnect } from "@/engine/validator"
import { WorkflowNodeView } from "@/components/nodes/WorkflowNode"
import { CanvasToolbar } from "@/components/workflow/CanvasToolbar"
import { useExecutionStore } from "@/stores/execution-store"
import type { NodeData, WorkflowEdge, WorkflowNode } from "@/lib/schemas/workflow"
import type { StatusName } from "@/components/ui/states"

interface FlowContextValue {
  workflowId: string
  onHandle: (nodeId: string, kind: "source" | "target", handle: string | null) => void
}

const FlowContext = createContext<FlowContextValue | null>(null)

function FlowNode({ id, data, selected }: NodeProps<Node<NodeData, "workflow">>) {
  const context = useContext(FlowContext)
  const status = useExecutionStore((state) => {
    if (!context || state.live?.workflowId !== context.workflowId) return "idle" as const
    return (state.live.nodeResults[id]?.status ?? "idle") as StatusName
  })
  const durationMs = useExecutionStore((state) => {
    if (!context || state.live?.workflowId !== context.workflowId) return undefined
    return state.live.nodeResults[id]?.durationMs
  })
  const isCondition = data.type === "condition"
  return (
    <div className="relative" data-testid={`workflow-node-${data.type}`}>
      {data.type !== "textInput" ? (
        <Handle
          type="target"
          position={Position.Left}
          id="in"
          className="af-handle"
          data-testid="handle-in"
          onClick={(event) => {
            event.stopPropagation()
            context?.onHandle(id, "target", null)
          }}
        />
      ) : null}
      <WorkflowNodeView data={data} selected={Boolean(selected)} status={status} durationMs={durationMs} />
      {isCondition ? (
        <>
          <Handle
            type="source"
            position={Position.Right}
            id="true"
            className="af-handle"
            style={{ top: "38%" }}
            data-testid="handle-true"
            onClick={(event) => {
              event.stopPropagation()
              context?.onHandle(id, "source", "true")
            }}
          />
          <Handle
            type="source"
            position={Position.Right}
            id="false"
            className="af-handle"
            style={{ top: "72%" }}
            data-testid="handle-false"
            onClick={(event) => {
              event.stopPropagation()
              context?.onHandle(id, "source", "false")
            }}
          />
        </>
      ) : data.type !== "output" ? (
        <Handle
          type="source"
          position={Position.Right}
          id="out"
          className="af-handle"
          data-testid="handle-out"
          onClick={(event) => {
            event.stopPropagation()
            context?.onHandle(id, "source", null)
          }}
        />
      ) : null}
    </div>
  )
}

const nodeTypes = { workflow: FlowNode }

export function StudioCanvas({
  workflowId,
  nodes,
  edges,
  selectedId,
  onNodesChange,
  onConnect,
  onEdgesDelete,
  onDropNode,
  onNodeDragStart,
  onHandleClick,
}: {
  workflowId: string
  nodes: WorkflowNode[]
  edges: WorkflowEdge[]
  selectedId: string | null
  onNodesChange: OnNodesChange<Node<NodeData, "workflow">>
  onConnect: OnConnect
  onEdgesDelete: (ids: string[]) => void
  onDropNode: (type: string, position: { x: number; y: number }) => void
  onNodeDragStart: OnNodeDrag
  onHandleClick: FlowContextValue["onHandle"]
}) {
  const context = useMemo(() => ({ workflowId, onHandle: onHandleClick }), [onHandleClick, workflowId])
  return (
    <FlowContext.Provider value={context}>
      <ReactFlowProvider>
        <CanvasSurface
          nodes={nodes}
          edges={edges}
          selectedId={selectedId}
          onNodesChange={onNodesChange}
          onConnect={onConnect}
          onEdgesDelete={onEdgesDelete}
          onDropNode={onDropNode}
          onNodeDragStart={onNodeDragStart}
        />
      </ReactFlowProvider>
    </FlowContext.Provider>
  )
}

function CanvasSurface({
  nodes,
  edges,
  selectedId,
  onNodesChange,
  onConnect,
  onEdgesDelete,
  onDropNode,
  onNodeDragStart,
}: {
  nodes: WorkflowNode[]
  edges: WorkflowEdge[]
  selectedId: string | null
  onNodesChange: OnNodesChange<Node<NodeData, "workflow">>
  onConnect: OnConnect
  onEdgesDelete: (ids: string[]) => void
  onDropNode: (type: string, position: { x: number; y: number }) => void
  onNodeDragStart: OnNodeDrag
}) {
  const flow = useReactFlow()
  const [minimap, setMinimap] = useState(true)
  const nodeKey = nodes.map((node) => node.id).join("|")
  useEffect(() => {
    if (!nodeKey) return
    const frame = requestAnimationFrame(() => {
      void flow.fitView({ padding: 0.15 })
    })
    return () => cancelAnimationFrame(frame)
  }, [flow, nodeKey])
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null)
  const live = useExecutionStore((state) => state.live)
  const reduced =
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches

  const rfNodes: Node<NodeData, "workflow">[] = nodes.map((node) => ({
    id: node.id,
    type: "workflow",
    position: node.position,
    initialWidth: 240,
    initialHeight: 76,
    data: node.data,
    selected: node.id === selectedId,
  }))
  const rfEdges: Edge[] = edges.map((edge) => {
    const targetStatus = live?.nodeResults[edge.target]?.status
    const sourceStatus = live?.nodeResults[edge.source]?.status
    const active = targetStatus === "running"
    const skipped = targetStatus === "skipped" || sourceStatus === "skipped"
    const selected = edge.id === selectedEdgeId
    return {
      id: edge.id,
      source: edge.source,
      target: edge.target,
      sourceHandle: edge.sourceHandle ?? undefined,
      selected,
      animated: active && !reduced,
      style: {
        stroke: active || selected ? "var(--primary)" : "var(--foreground-muted)",
        strokeWidth: selected ? 2 : 1.5,
        strokeDasharray: skipped ? "5 4" : undefined,
      },
    }
  })

  return (
    <div className="relative h-full min-h-0">
      <ReactFlow
        nodes={rfNodes}
        edges={rfEdges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onConnect={onConnect}
        isValidConnection={(connection) =>
          Boolean(connection.source && connection.target) &&
          canConnect(
            { nodes, edges },
            {
              source: connection.source ?? "",
              target: connection.target ?? "",
              sourceHandle: connection.sourceHandle,
            },
          )
        }
        onNodeDragStart={onNodeDragStart}
        onEdgeClick={(_, edge) => setSelectedEdgeId(edge.id)}
        onPaneClick={() => setSelectedEdgeId(null)}
        onEdgesDelete={(deleted) => onEdgesDelete(deleted.map((edge) => edge.id))}
        onDragOver={(event) => {
          event.preventDefault()
          event.dataTransfer.dropEffect = "move"
        }}
        onDrop={(event) => {
          event.preventDefault()
          const type = event.dataTransfer.getData("application/agentflow-node")
          if (!type) return
          onDropNode(type, flow.screenToFlowPosition({ x: event.clientX, y: event.clientY }))
        }}
        fitView
        fitViewOptions={{ padding: 0.15 }}
        onlyRenderVisibleElements={false}
        minZoom={0.25}
        maxZoom={2}
        proOptions={{ hideAttribution: false }}
        deleteKeyCode={["Backspace", "Delete"]}
        style={{ background: "var(--canvas)" }}
      >
        <Background variant={BackgroundVariant.Dots} gap={20} size={0.8} color="var(--canvas-grid)" />
        {minimap ? (
          <MiniMap
            pannable
            zoomable
            bgColor="var(--surface)"
            maskColor="var(--overlay)"
            nodeColor="var(--border-strong)"
            ariaLabel="Workflow minimap"
          />
        ) : null}
      </ReactFlow>
      <CanvasToolbar
        minimap={minimap}
        onZoomIn={() => flow.zoomIn()}
        onZoomOut={() => flow.zoomOut()}
        onFit={() => flow.fitView({ padding: 0.15 })}
        onReset={() => flow.setViewport({ x: 0, y: 0, zoom: 1 })}
        onToggleMinimap={() => setMinimap((current) => !current)}
      />
    </div>
  )
}
