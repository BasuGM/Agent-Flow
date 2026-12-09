import { Suspense } from "react"
import { StudioWorkspace } from "@/components/workflow/StudioWorkspace"
import { LoadingState } from "@/components/ui/states"

export default function StudioPage() {
  return (
    <Suspense fallback={<LoadingState label="Opening studio" />}>
      <StudioWorkspace />
    </Suspense>
  )
}
