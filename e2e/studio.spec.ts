import { expect, test, type Page } from "@playwright/test"

async function mockOllama(page: Page) {
  await page.route("**/api/ollama/**", async (route) => {
    const url = route.request().url()
    if (url.includes("/generate")) {
      await route.fulfill({ status: 503, json: { error: "Ollama is not running. Start it with ollama serve." } })
      return
    }
    await route.fulfill({
      json: {
        ok: false,
        models: [],
        error: {
          code: "unavailable",
          message: "Ollama is not running.",
          hint: "Start it with ollama serve.",
        },
      },
    })
  })
}

test.beforeEach(async ({ page }) => {
  await mockOllama(page)
})

test("creates, runs, and restores a demo workflow", async ({ page }) => {
  await page.goto("/")
  await page.getByTestId("create-workflow").click()
  await expect(page.getByTestId("run-mode-label")).toContainText("simulated responses")
  await expect(page.getByTestId("run-workflow")).toHaveText("Run demo")

  await page.getByTestId("library-textInput").click()
  await page.getByTestId("library-aiModel").click()
  await page.getByTestId("library-output").click()
  await expect(page.getByTestId("workflow-node-textInput")).toBeVisible()

  await page.getByTestId("workflow-node-textInput").locator("[data-testid=handle-out]").click()
  await page.getByTestId("workflow-node-aiModel").locator("[data-testid=handle-in]").click()
  await page.getByTestId("workflow-node-aiModel").locator("[data-testid=handle-out]").click()
  await page.getByTestId("workflow-node-output").locator("[data-testid=handle-in]").click()

  await page.getByTestId("workflow-node-textInput").click()
  await page.getByLabel("Text").fill("Local notes stay on this computer.")
  await page.getByTestId("workflow-node-aiModel").click()
  await page.locator("#ai-system").fill("Reply with one short sentence.")
  await page.getByTestId("run-workflow").click()
  await expect(page.getByText("Demo mode did not call a local model")).toBeVisible()
  await expect(page.getByRole("button", { name: "Run demo" })).toBeEnabled()

  await page.reload()
  await expect(page.getByTestId("workflow-node-textInput")).toBeVisible()
  await expect(page.getByTestId("workflow-node-aiModel")).toBeVisible()
  await page.getByTestId("workflow-node-aiModel").click()
  await expect(page.locator("#ai-system")).toHaveValue("Reply with one short sentence.")

  await page.getByRole("link", { name: "History" }).click()
  await expect(page.getByTestId("history-row").first()).toBeVisible()
  await page.getByTestId("history-row").first().click()
  await expect(page.getByTestId("execution-output")).toContainText("Demo mode did not call a local model")
})

test("switches to the dark theme", async ({ page }) => {
  await page.goto("/settings")
  await page.getByRole("radio", { name: "Dark" }).check()
  await expect(page.locator("html")).toHaveClass(/dark/)
  await page.reload()
  await expect(page.locator("html")).toHaveClass(/dark/)
})
