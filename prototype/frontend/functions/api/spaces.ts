import type { Env } from '../_shared/env'
import { getAdapter } from '../_shared/adapter'

export const onRequestGet = async ({ env }: { env: Env }) => {
  const features = await getAdapter(env).listSpaces()
  return Response.json({ type: 'FeatureCollection', features })
}
