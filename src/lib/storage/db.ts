import {
  defaultSettings,
  executionSchema,
  settingsSchema,
  workflowSchema,
  type AppSettings,
  type ExecutionRecord,
  type WorkflowDocument,
} from "@/lib/schemas/workflow"

const DB_NAME = "agentflow"
const DB_VERSION = 1
const MAX_EXECUTIONS = 100

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains("workflows")) {
        db.createObjectStore("workflows", { keyPath: "id" })
      }
      if (!db.objectStoreNames.contains("executions")) {
        const store = db.createObjectStore("executions", { keyPath: "id" })
        store.createIndex("startedAt", "startedAt")
        store.createIndex("workflowId", "workflowId")
      }
      if (!db.objectStoreNames.contains("settings")) {
        db.createObjectStore("settings", { keyPath: "id" })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error)
    transaction.onabort = () => reject(transaction.error)
  })
}

async function withDatabase<T>(run: (db: IDBDatabase) => Promise<T>): Promise<T> {
  const db = await openDatabase()
  try {
    return await run(db)
  } finally {
    db.close()
  }
}

export async function listWorkflows(): Promise<WorkflowDocument[]> {
  return withDatabase(async (db) => {
    const transaction = db.transaction("workflows", "readonly")
    const rows = await requestToPromise(transaction.objectStore("workflows").getAll())
    await transactionDone(transaction)
    return rows.flatMap((row) => {
      const parsed = workflowSchema.safeParse(row)
      return parsed.success ? [parsed.data] : []
    })
  })
}

export async function saveWorkflow(workflow: WorkflowDocument): Promise<void> {
  await withDatabase(async (db) => {
    const transaction = db.transaction("workflows", "readwrite")
    transaction.objectStore("workflows").put(workflow)
    await transactionDone(transaction)
  })
}

export async function deleteWorkflowRecord(id: string): Promise<void> {
  await withDatabase(async (db) => {
    const transaction = db.transaction("workflows", "readwrite")
    transaction.objectStore("workflows").delete(id)
    await transactionDone(transaction)
  })
}

export async function listExecutions(): Promise<ExecutionRecord[]> {
  return withDatabase(async (db) => {
    const transaction = db.transaction("executions", "readonly")
    const rows = await requestToPromise(transaction.objectStore("executions").getAll())
    await transactionDone(transaction)
    return rows.flatMap((row) => {
      const parsed = executionSchema.safeParse(row)
      return parsed.success ? [parsed.data] : []
    })
  })
}

export async function saveExecution(record: ExecutionRecord): Promise<void> {
  await withDatabase(async (db) => {
    const transaction = db.transaction("executions", "readwrite")
    transaction.objectStore("executions").put(record)
    await transactionDone(transaction)
  })
  const all = await listExecutions()
  if (all.length <= MAX_EXECUTIONS) return
  const extra = [...all].sort((a, b) => a.startedAt.localeCompare(b.startedAt)).slice(0, all.length - MAX_EXECUTIONS)
  for (const record of extra) {
    await deleteExecution(record.id)
  }
}

export async function deleteExecution(id: string): Promise<void> {
  await withDatabase(async (db) => {
    const transaction = db.transaction("executions", "readwrite")
    transaction.objectStore("executions").delete(id)
    await transactionDone(transaction)
  })
}

export async function clearExecutions(): Promise<void> {
  await withDatabase(async (db) => {
    const transaction = db.transaction("executions", "readwrite")
    transaction.objectStore("executions").clear()
    await transactionDone(transaction)
  })
}

export async function readSettings(): Promise<AppSettings> {
  return withDatabase(async (db) => {
    const transaction = db.transaction("settings", "readonly")
    const row = await requestToPromise(transaction.objectStore("settings").get("app"))
    await transactionDone(transaction)
    const parsed = settingsSchema.safeParse(row)
    return parsed.success ? parsed.data : defaultSettings
  })
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await withDatabase(async (db) => {
    const transaction = db.transaction("settings", "readwrite")
    transaction.objectStore("settings").put(settings)
    await transactionDone(transaction)
  })
}
