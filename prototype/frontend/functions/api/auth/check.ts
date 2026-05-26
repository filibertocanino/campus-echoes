import type { Env } from '../../_shared/env'

export const onRequestGet = async ({ request, env }: { request: Request; env: Env }) => {
  const session = new URL(request.url).searchParams.get('session')
  if (!session) return Response.json({ ok: false }, { status: 400 })

  const raw = await env.MITA_KV.get(`session:${session}`)
  if (!raw) return Response.json({ ok: false }, { status: 401 })

  const { email } = JSON.parse(raw) as { email: string }
  return Response.json({ ok: true, email })
}
