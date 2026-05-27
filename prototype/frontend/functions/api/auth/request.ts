import type { Env } from '../../_shared/env'

const BASE = 'https://campus-echoes.filibertocanino.it'
const PDF = {
  guide:     `${BASE}/beta-guide.html`,
  locandine: `${BASE}/locandine.pdf`,
  targhe:    `${BASE}/targhe.pdf`,
}

export const onRequestPost = async ({ request, env }: { request: Request; env: Env }) => {
  const { email, lang } = await request.json() as { email?: string; lang?: string }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json({ error: 'invalid_email' }, { status: 400 })
  }

  const token = crypto.randomUUID()
  const appUrl = env.APP_URL ?? 'http://localhost:8788'
  const langParam = lang === 'it' ? 'it' : 'en'
  const magic_link = `${appUrl}/access?token=${token}&lang=${langParam}`

  await env.MITA_KV.put(`token:${token}`, JSON.stringify({ email }), { expirationTtl: 86400 })

  if (!env.WORKER_SECRET) {
    console.log(`[auth] dev magic_link for ${email}: ${magic_link}`)
    return Response.json({ ok: true, dev_link: magic_link })
  }

  const workerUrl = env.WORKER_URL ?? 'https://contact.filibertocanino.it'
  try {
    const r = await fetch(`${workerUrl}/send-magic-link`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${env.WORKER_SECRET}`,
      },
      body: JSON.stringify({
        to: email,
        magic_link,
        lang: lang === 'it' ? 'it' : 'en',
        expires_in_hours: 24,
        guide_url:     PDF.guide,
        locandine_url: PDF.locandine,
        targhe_url:    PDF.targhe,
      }),
    })
    if (!r.ok) {
      console.error('[auth] worker error', r.status)
      return Response.json({ error: 'mail_failed' }, { status: 502 })
    }
    return Response.json({ ok: true })
  } catch (err) {
    console.error('[auth] fetch error', err)
    return Response.json({ error: 'mail_failed' }, { status: 502 })
  }
}
