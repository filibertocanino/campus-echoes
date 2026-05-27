// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  ssr: false,

  nitro: {
    preset: 'static',
  },

  css: [
    '~/assets/main.css',
  ],

  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover' },
        { name: 'theme-color', content: '#f6f4ee' },
        { name: 'description', content: 'Campus Echoes - prototipo MITA, Politecnico di Milano' },
      ],
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Spectral:ital,wght@0,400;0,500;1,400;1,500&display=swap',
        },
      ],
    },
  },

  runtimeConfig: {
    public: {
      // Prod (CF Pages): '/api' → Pages Functions sulla stessa origine.
      // Dev con wrangler pages dev: '/api' (same origin).
      // Dev senza wrangler: imposta NUXT_PUBLIC_API_BASE_URL=http://localhost:8787
      apiBaseUrl: process.env.NUXT_PUBLIC_API_BASE_URL ?? '/api',
      // Versioning: SHA del commit di build (CF Pages auto-iniettato a build-time).
      buildVersion: process.env.CF_PAGES_COMMIT_SHA?.slice(0, 7) ?? 'local-dev',
    },
  },

  devtools: { enabled: false },
})
