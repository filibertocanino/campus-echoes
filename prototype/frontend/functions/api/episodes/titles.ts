import type { Env } from '../../_shared/env'
import { getAdapter } from '../../_shared/adapter'

export const onRequestGet = async ({ env }: { env: Env }) => {
  const titles = await getAdapter(env).listEpisodeTitles()
  return Response.json(titles)
}
