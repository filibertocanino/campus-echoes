// Tipi minimi definiti inline per evitare dipendenza da @cloudflare/workers-types a compile time.
interface KVNamespace {
  get(key: string): Promise<string | null>
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>
  delete(key: string): Promise<void>
}

interface D1Statement {
  bind(...v: unknown[]): D1Statement
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>
  first<T = Record<string, unknown>>(): Promise<T | null>
}

interface D1Database {
  prepare(query: string): D1Statement
}

export interface Env {
  MITA_KV: KVNamespace
  CAMPUS_DB?: D1Database
  LLM_PROVIDER?: string
  AZURE_FOUNDRY_ENDPOINT?: string
  AZURE_FOUNDRY_API_KEY?: string
  AZURE_FOUNDRY_MODEL?: string
  AZURE_OPENAI_ENDPOINT?: string
  AZURE_OPENAI_API_KEY?: string
  AZURE_OPENAI_DEPLOYMENT?: string
  RETRIEVAL_GROUNDING_ENABLED?: string
  WORKER_URL?: string
  WORKER_SECRET?: string
  APP_URL?: string
  CF_PAGES_COMMIT_SHA?: string
}
