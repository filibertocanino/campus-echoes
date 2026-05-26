import type { Env } from '../../_shared/env'

export const onRequestGet = async ({ request, env }: { request: Request; env: Env }) => {
  const token = new URL(request.url).searchParams.get('token')
  if (!token) return Response.json({ error: 'missing_token' }, { status: 400 })

  const raw = await env.MITA_KV.get(`token:${token}`)
  if (!raw) return Response.json({ error: 'invalid_or_expired_token' }, { status: 401 })

  const { email } = JSON.parse(raw) as { email: string }
  // token NON eliminato: scade naturalmente via expirationTtl KV (86400s).
  // L'utente può ri-usare lo stesso link per tutta la sua validità di 24h.

  const session = crypto.randomUUID()
  await env.MITA_KV.put(`session:${session}`, JSON.stringify({ email }), { expirationTtl: 604800 })

  return Response.json({ ok: true, session, email })
}
