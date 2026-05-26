import type { Env } from '../_shared/env'
import type { Filters } from '../_shared/types'
import { getAdapter } from '../_shared/adapter'

export const onRequestPost = async ({ request, env }: { request: Request; env: Env }) => {
  const start = Date.now()
  const { query = '', filters = {}, limit = 5 } = await request.json() as {
    query?: string; filters?: Filters; limit?: number
  }
  try {
    const results = await getAdapter(env).retrieve(query, filters as Filters, Math.min(limit, 20))
    return Response.json({ results, took_ms: Date.now() - start })
  } catch (err) {
    console.error('[retrieve]', err)
    return Response.json({ error: 'retrieve_failed' }, { status: 500 })
  }
}
