import { Suspense } from "react"
import { HomeDashboard } from "@/components/dashboard/HomeDashboard"
import { LoadingState } from "@/components/ui/states"

export default function HomePage() {
  return (
    <Suspense fallback={<LoadingState label="Loading workspace" />}>
      <HomeDashboard />
    </Suspense>
  )
}
