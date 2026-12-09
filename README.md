# AgentFlow

![Node.js 22](https://img.shields.io/badge/Node.js-22-43853D?logo=nodedotjs&logoColor=white)
![Next.js 16](https://img.shields.io/badge/Next.js-16-111827?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-087EA4?logo=react&logoColor=white)
![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Ollama](https://img.shields.io/badge/Ollama-local-000000?logo=ollama&logoColor=white)

**Connect a few nodes. Run them on this computer.** A workflow is a path you can see. Text goes in, a prompt or a model step changes it, and an output shows the result. Demo runs in the browser. Local runs call Ollama on this machine. There is no account.

- **The path is the workflow.** Text Input, a prompt or a model, a condition, and an output. Click a node in the library or drag it onto the canvas.
- **The mode is chosen before Run.** Demo labels every simulated reply. Local calls the model installed on this machine.
- **The work stays here.** Workflows, settings, and the latest 100 runs are stored in this browser.

![The studio. Text Summarizer is three connected nodes: Text Input, an AI Model on qwen3:0.6b, and a markdown Output. The node library sits on the left, and Demo is selected.](docs/images/hero.png)

The studio is a library, a canvas, and an inspector. **Text Summarizer** starts as three nodes: the notes, one model step on **qwen3:0.6b**, and a markdown **Output**. **Demo** is selected, and the line under the name says this run uses simulated responses. **Run demo** walks the path. **Local** is the other choice, once Ollama is up.

## Quick start

Use npm and Node.js 22.

```sh
npm install
npm run dev
```

Open [AgentFlow locally](http://127.0.0.1:3000). The dev server binds to `127.0.0.1:3000`. Choose **Try summarizer**, or open **Text Summarizer** under Templates.

Demo does not need a model. For a local run:

```sh
ollama serve
ollama pull qwen3:0.6b
```

**qwen3:0.6b** is the default model, about 498 MB. Optional models, when they are installed: Gemma 3 270M (`gemma3:270m`), Qwen 2.5 0.5B (`qwen2.5:0.5b`), and Qwen3 1.7B (`qwen3:1.7b`).

## Screens

![The home page. My Workspace shows two workflows and one execution. Sentiment Analyzer and Text Summarizer are in the list, six templates sit below, and the side rail shows one successful run and qwen3:0.6b.](docs/images/home.png)

The home page is the workspace. **Create workflow** starts a blank graph. **Import** and **Export** move a workflow as JSON. The list shows what is saved in this browser, with rename, duplicate, export, and delete on each row. Six templates sit under that, each one sized for a small local model. The rail counts successful and failed runs, shows whether Ollama is connected, and keeps **API spending** at ₹0 because inference stays on this computer.

![A finished demo run. Text Input, AI Model, and Output each show a check and a duration. The inspector has the Output node open, marked Completed, with a simulated three-bullet summary.](docs/images/run.png)

**Run demo** walks the nodes in order. Each card picks up a duration. The inspector opens on **Output** and shows the text that arrived there, with **Copy** and **Download**. A demo result begins with **Simulated response**. That text is a stand-in, so you can see the path before a model is installed.

![Sentiment Analyzer. Feedback flows into an AI Model, then a condition that checks for the word positive, then two outputs labeled True and False.](docs/images/branch.png)

**Sentiment Analyzer** is the same idea with a split. The condition keeps the branch whose text contains `positive` and marks the other branch skipped. A workflow has one incoming connection per node, so the two outputs stay separate. They do not merge back into one node.

![Execution history. Text Summarizer completed in 542 ms across 3 nodes in Demo. Under the table, the run is open: the simulated summary, then Text Input, AI Model, and Output, each completed.](docs/images/history.png)

History keeps the run after you leave the studio. The table shows the workflow, status, time, duration, node count, and mode. Open a row and the same result is there again, followed by every node in the order it ran. A reload marks a run that was still going as **Interrupted**.

![Settings. The workspace is named My Workspace. Ollama is connected, with qwen3:0.6b at 498 MB. Temperature is 0.3, context length is 2048, and the maximum output is 256 tokens. Theme is Light and the default run mode is Demo.](docs/images/settings.png)

Settings is four cards. The workspace name stays on this computer. **Ollama** lists the models it can see at `127.0.0.1:11434`, and the default generation is temperature 0.3, a 2048 token context, and 256 output tokens. Thinking mode is sent as disabled. Theme is light, dark, or system. The default run mode is Demo or Local. **Export data**, **Import data**, and **Clear history** act on this browser only.

## One picture

A run is checked before it starts. The mode you picked is the mode that finishes. Text enters at the single Text Input, `{{input}}` is replaced in a prompt, and a model step or a text transform produces the next value. A condition follows one branch. The output is written into history on this computer.

```mermaid
flowchart TD
    accTitle: How a workflow run moves
    accDescr: The graph is checked, then the chosen mode is locked. Text moves from the input through a prompt, a model, or a transform. A condition follows one branch and skips the other. The output is saved in this browser.
    workflow["Workflow"] --> check["Preflight check"]
    check --> mode["Demo or Local"]
    mode --> input["Text Input"]
    input --> step["Prompt, model, or transform"]
    step --> condition{"Condition"}
    condition --> taken["Taken branch"]
    condition --> skipped["Skipped branch"]
    taken --> output["Output"]
    output --> history["History on this computer"]
```

If Ollama is offline, a local run does not start. Stop cancels the browser request and the upstream Ollama generate call. [Validation](src/engine/validator.ts) · [Run](src/engine/executor.ts) · [Node steps](src/engine/handlers.ts) · [Prompts](src/engine/prompt.ts)

<details>
<summary>What stays on this computer</summary>

- **The workflow.** Nodes, edges, and the name. A template you open becomes a copy you can edit.
- **The run.** Mode, model, each node's output, and the final text. The latest 100 runs are kept.
- **The session.** Theme, workspace name, default model, temperature, context length, and maximum output tokens.

[Workflow schema](src/lib/schemas/workflow.ts) · [IndexedDB](src/lib/storage/db.ts) · [Ollama proxy](src/app/api/ollama/generate/route.ts)

</details>

## Places

| Route | What you can do |
| --- | --- |
| [`/`](http://127.0.0.1:3000/) | See the workspace, start from a template, and import or export JSON. |
| `/studio/[id]` | Edit the graph, choose Demo or Local, and run. |
| [`/history`](http://127.0.0.1:3000/history) | Filter runs and open one down to the node. |
| [`/settings`](http://127.0.0.1:3000/settings) | Name the workspace, point at Ollama, and pick a theme. |

## Templates

| Template | Path |
| --- | --- |
| Text Summarizer | Input, model, output |
| Translator | Input, prompt, model, output |
| Sentiment Analyzer | Input, model, condition, two outputs |
| Code Explainer | Input, model, output |
| Email Writer | Input, prompt, model, output |
| Multi-step Content Writer | Input, writer model, editor model, output |

## Interface

The header is Home, Studio, History, and Settings, with the Ollama status and the theme control on the right. Home is three columns from 1100px up: workspace, the workflow list, and the insights rail. The studio keeps the library, the canvas, and the inspector side by side at that width. Below it, the inspector overlays the canvas. Geist carries the type. Drawing is a node canvas. Nothing here asks for an account.

## Developer notes

<details>
<summary>Commands</summary>

- `npm run dev` starts the development server on `127.0.0.1:3000`.
- `npm run typecheck` runs `tsc --noEmit`. `npm run lint` runs ESLint.
- `npm test` runs the Vitest suite. `npm run test:e2e` runs Playwright against the dev server.
- `npm run build` writes the production build.

```sh
npm test
npm run typecheck
npm run lint
npm run test:e2e
npm run build
```

Unit tests cover validation, ordering, branching, prompt substitution, import rejection, cancellation, and interrupted runs. Playwright runs the studio in demo mode.

</details>

<details>
<summary>Architecture</summary>

- **Routes.** `src/app/` is the App Router. The studio and the execution engine run in the browser. Next.js routes only proxy Ollama at `http://127.0.0.1:11434`.
- **Engine.** `src/engine/validator.ts` rejects a missing input, a cycle, a merged branch, and a graph with no reachable output. `src/engine/executor.ts` locks the mode, walks the nodes, and writes the record when the run starts. `src/engine/handlers.ts` runs each node. A failed node stops the run.
- **State.** Zustand stores hold the open workflow, the live run, and settings. The documents are validated with Zod and kept in IndexedDB.
- **Model calls.** `src/app/api/ollama/generate/route.ts` streams NDJSON from Ollama. Cancelling the run aborts that upstream request.

</details>

## Known limitations

- A workflow needs exactly one Text Input. It does not support loops, parallel branches that merge, or more than one incoming connection.
- Only one inference runs at a time.
- The default model is small, so prompts should stay short.
- Demo output is a labeled simulation.
- The HTTP Request node is not in this version.
- Execution history keeps the latest 100 runs.
