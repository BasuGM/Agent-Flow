export function PageContainer({ children }: { children: React.ReactNode }) {
  return (
    <div className="h-full overflow-y-auto">
      <div className="af-page mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-3 pt-6 pb-8 md:px-4">
        {children}
      </div>
    </div>
  )
}
