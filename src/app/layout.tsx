import type { Metadata } from "next"
import Script from "next/script"
import { GeistMono } from "geist/font/mono"
import { GeistSans } from "geist/font/sans"
import { Suspense } from "react"
import { AppHeader } from "@/components/layout/AppHeader"
import { Providers } from "@/components/layout/Providers"
import { TooltipProvider } from "@/components/ui/tooltip"
import "./globals.css"

export const metadata: Metadata = {
  title: "AgentFlow",
  description: "Local AI workflow studio",
}

const themeBoot = `(function(){try{var t=localStorage.getItem("agentflow-theme");if(t!=="dark"&&t!=="light"&&t!=="system")t="light";var d=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);document.documentElement.style.colorScheme=d?"dark":"light";}catch(e){}})();`

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${GeistSans.variable} ${GeistMono.variable} h-dvh`}>
      <body className="h-dvh overflow-hidden bg-background text-foreground antialiased">
        <Script id="agentflow-theme" strategy="beforeInteractive">
          {themeBoot}
        </Script>
        <TooltipProvider>
          <Providers>
            <Suspense fallback={<div className="h-14 border-b border-border bg-surface" />}>
              <AppHeader />
            </Suspense>
            <div className="h-[calc(100dvh-56px)] min-h-0">{children}</div>
          </Providers>
        </TooltipProvider>
      </body>
    </html>
  )
}
