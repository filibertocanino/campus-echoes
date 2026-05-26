import { MockJsonAdapter } from './MockJsonAdapter'
import { D1Adapter } from './D1Adapter'
import type { CampusMemoryEpisode, RetrievalAdapter, SpaceFeature } from './types'
import type { Env } from './env'
import campusData from './campus_memory.mock.json'
import spacesData from './spaces.mock.json'

const mockAdapter = new MockJsonAdapter(
  campusData as unknown as CampusMemoryEpisode[],
  (spacesData as unknown as { features: SpaceFeature[] }).features,
)

export function getAdapter(env: Env): RetrievalAdapter {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  if (env.CAMPUS_DB) return new D1Adapter(env.CAMPUS_DB as any)
  return mockAdapter
}
