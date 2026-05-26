// CORS per dev locale (frontend :3000 / wrangler :8788 separati).
// In produzione frontend e API sono sulla stessa origine → header non necessari
// ma non causano problemi.
export const onRequest = async ({ request, next }: { request: Request; next: () => Promise<Response> }) => {
  const origin = request.headers.get('Origin') ?? ''
  const isLocal = origin.startsWith('http://localhost') || origin.startsWith('http://127.0.0.1')
  const isPagesDev = /^https:\/\/[a-z0-9-]+\.pages\.dev$/i.test(origin)
  const allowed = !origin || isLocal || isPagesDev

  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': allowed && origin ? origin : '',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Max-Age': '86400',
      },
    })
  }

  const response = await next()
  if (!allowed || !origin) return response

  const out = new Response(response.body, response)
  out.headers.set('Access-Control-Allow-Origin', origin)
  return out
}
