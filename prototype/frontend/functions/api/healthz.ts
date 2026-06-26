import type { Env } from '../_shared/env'

export const onRequestGet = ({ env }: { env: Env }) => {
  const version = env.CF_PAGES_COMMIT_SHA?.slice(0, 7) ?? 'cf-pages'
  const provider = env.LLM_PROVIDER ?? 'azure-foundry'
  const model = provider === 'azure-openai'
    ? (env.AZURE_OPENAI_DEPLOYMENT ?? 'gpt-4o-mini')
    : (env.AZURE_FOUNDRY_MODEL ?? 'grok-4-20-reasoning')
  const ttsBase = env.TTS_ENDPOINT
    || (provider === 'azure-openai' ? env.AZURE_OPENAI_ENDPOINT : env.AZURE_FOUNDRY_ENDPOINT)
  const ttsEnabled = !!(ttsBase && (env.TTS_API_KEY || (provider === 'azure-openai' ? env.AZURE_OPENAI_API_KEY : env.AZURE_FOUNDRY_API_KEY)))

  return Response.json({
    ok: true,
    version,
    cf_pages: true,
    mode: env.CAMPUS_DB ? 'd1' : 'mock',
    llm_provider: provider,
    llm_model: model,
    tts_enabled: ttsEnabled,
    tts_model: ttsEnabled ? (env.TTS_MODEL ?? 'gpt-4o-mini-tts') : null,
    tts_voice: ttsEnabled ? (env.TTS_VOICE ?? 'nova') : null,
  })
}
