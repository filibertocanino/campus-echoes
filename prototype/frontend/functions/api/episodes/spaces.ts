import type { Env } from '../../_shared/env'
import { getAdapter } from '../../_shared/adapter'

export const onRequestGet = async ({ env }: { env: Env }) => {
  const spaces = await getAdapter(env).listEpisodeSpaces()
  return Response.json(spaces)
}
