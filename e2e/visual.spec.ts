import { expect, test } from "@playwright/test"

const pages = [
  { name: "home", path: "/" },
  { name: "history", path: "/history" },
  { name: "settings", path: "/settings" },
] as const

test("captures light and dark layouts", async ({ page }) => {
  await page.route("**/api/ollama/**", async (route) => {
    await route.fulfill({
      json: {
        ok: false,
        models: [],
        error: { code: "unavailable", message: "Ollama is not running.", hint: "Start it with ollama serve." },
      },
    })
  })

  for (const theme of ["light", "dark"] as const) {
    await page.goto("/settings")
    await page.getByRole("radio", { name: theme === "dark" ? "Dark" : "Light" }).check()
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 })
      for (const entry of pages) {
        await page.goto(entry.path)
        await expect(page.getByRole("banner")).toBeVisible()
        await page.addStyleTag({ content: "nextjs-portal{display:none!important}" })
        await page.screenshot({
          path: `test-results/screenshots/${entry.name}-${theme}-${width}.png`,
          fullPage: true,
        })
      }
    }
  }

  await page.goto("/settings")
  await page.getByRole("radio", { name: "Light" }).check()
  await expect(page.locator("html")).not.toHaveClass(/dark/)
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto("/")
  await expect(page.locator("html")).not.toHaveClass(/dark/)
  await page.getByTestId("template-text-summarizer").click()
  await expect(page.getByTestId("workflow-node-textInput")).toBeVisible()
  await expect(page.locator("html")).not.toHaveClass(/dark/)
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" })
  await page.screenshot({ path: "test-results/screenshots/studio-light-1366.png", fullPage: false })
})
