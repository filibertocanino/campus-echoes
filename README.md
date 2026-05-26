# Campus Echoes

Prototipo d'esame per "Multimedia Interactive Technologies and Applications",
Politecnico di Milano, sessione estiva 2026. Studente: Filiberto Canino.


---

## Architettura di produzione

```
[Browser] ──HTTPS──> [Cloudflare Pages]
                       ├── SPA statica (Nuxt 3, SSR=false, preset=static)
                       └── /api/* → CF Pages Functions (V8 Workers)
                                        ├── /api/chat        → Azure AI Foundry (LLM)
                                        ├── /api/healthz     → status + versione
                                        ├── /api/spaces      → lista spazi (D1 o mock)
                                        ├── /api/retrieve    → retrieval diretto
                                        ├── /api/dbcheck     → ispezione DB
                                        └── /api/auth/*      → magic link (CF KV)
                                                │
                                    CF D1 (campus-echoes-corpus)
                                    CF KV (MITA_KV)
                                    Azure AI Foundry / Azure OpenAI
```

Tutto gira su Cloudflare.

---

## Dev locale

Prerequisiti: Node >= 20, wrangler >= 4, account Cloudflare con accesso al progetto.

```bash
cd prototype/frontend
npm install

# Con wrangler (consigliato - Functions + D1 locali):
npm run pages:dev
# → http://localhost:8788 (SPA + Functions + mock KV)

# Solo Nuxt (no Functions):
npm run dev
# → http://localhost:3000 (SPA; le chiamate /api/* falliscono senza wrangler)
```

In dev senza `NUXT_PUBLIC_API_BASE_URL`, il frontend usa `/api` sulla stessa origine
(wrangler la serve). Per puntare a un backend esterno:

```bash
NUXT_PUBLIC_API_BASE_URL=https://campus-echoes.filibertocanino.it/api npm run dev
```

Smoke test locale:
```bash
curl http://localhost:8788/api/healthz
# → {"ok":true,"version":"local-dev","mode":"d1"|"mock","llm_provider":"..."}
```

---

## Deploy - Cloudflare Pages

### 1. CF Pages - prima installazione

1. `dash.cloudflare.com` → Workers & Pages → Create → Pages → Connect to Git.
2. Seleziona `MITA-Campus-Echoes`.
3. Configura:
   - **Root directory**: `prototype/frontend`
   - **Framework preset**: Nuxt.js
   - **Build command**: `npm run generate`
   - **Build output directory**: `.output/public`
4. **Non impostare** `NUXT_PUBLIC_API_BASE_URL` - in produzione la SPA usa `/api` sulla
   stessa origine CF Pages.

### 2. Secrets CF Pages

Via dashboard (Settings → Environment variables) o `wrangler secret put`:

| Variabile | Dove | Tipo |
|---|---|---|
| `AZURE_FOUNDRY_API_KEY` | CF Pages vars | Secret |
| `WORKER_SECRET` | CF Pages vars | Secret |

Le variabili non segrete sono gia' in `wrangler.toml` (`[vars]`).

### 3. D1 - primo setup (una tantum)

```bash
# Crea il database
wrangler d1 create campus-echoes-corpus

# Aggiorna wrangler.toml con il database_id nell'output sopra
# (riga database_id sotto [[d1_databases]])

# Applica schema + dati
wrangler d1 execute campus-echoes-corpus --file=migrations/0001_corpus.sql
wrangler d1 execute campus-echoes-corpus --file=migrations/0002_seed.sql
wrangler d1 execute campus-echoes-corpus --file=migrations/0003_repair_fts.sql
wrangler d1 execute campus-echoes-corpus --file=migrations/0004_fix_emdash.sql

# Verifica
wrangler d1 execute campus-echoes-corpus --command="SELECT COUNT(*) FROM episodes"
# → 14
```

Se `0005_image_url.sql` ha URL reali (dopo generazione thumbnail Gamma):
```bash
wrangler d1 execute campus-echoes-corpus --file=migrations/0005_image_url.sql
```

### 4. KV - primo setup (una tantum)

Il namespace `MITA_KV` e' gia' configurato in `wrangler.toml` con l'ID corretto.
Non serve azione manuale: CF Pages lo bindera' automaticamente.

### 5. Verifica post-deploy

```bash
curl https://campus-echoes.filibertocanino.it/api/healthz
# → {"ok":true,"version":"<sha7>","mode":"d1","llm_provider":"azure-foundry","llm_model":"grok-4-20-reasoning",...}
```

Il `version` deve coincidere con `git log -1 --format=%h`. Se non coincide, il build
e' ancora in corso o e' fallito.

---

## Struttura del repo

```
MITA-Campus-Echoes/
├── prototype/
│   └── frontend/
│       ├── pages/             # T1 (/task1), T2 (/task2), T3 (/task3, /task3v1-1)
│       ├── functions/api/     # CF Pages Functions (Workers)
│       ├── components/        # ChatMessage, CitationChip, OnboardingModal, SpaceOverlay
│       ├── composables/       # useSpeech, useFusion, useReferentTracker, useTheme
│       ├── migrations/        # SQL D1 (0001-0005)
│       ├── assets/            # qr-codes SVG (14), nft-markers SVG (3)
│       ├── public/            # ar-nft.html (A-Frame/AR.js NFT iframe)
│       └── wrangler.toml      # config CF Pages + D1 + KV + vars LLM
├── data/                      # campus_memory.mock.json, campus_memory.real.json
├── context/                   # decisions.md, roadmap.md, schema.md
├── assets/qr-codes/           # SVG QR per le 14 targhe fisiche (stampa A5)
└── assets/nft-markers/        # SVG targhe NFT per AR.js + istruzioni training
```

---

## Checklist demo Android Chrome

Dispositivo target: **Android Chrome** (HTTPS obbligatorio per camera + mic).

### Prima della demo (da casa)

- [ ] Stampa i 14 QR code da `assets/qr-codes/` (uno per episodio, A5 o piu' grande)
- [ ] Stampa le 3 targhe NFT da `assets/nft-markers/images/` (`nft_de_donato.svg`,
      `nft_cripta_trifoglio.svg`, `nft_bovisa.svg`) - almeno A4, carta opaca
- [ ] Verifica `GET /api/healthz` risponde `"mode":"d1"` e `"version"` = HEAD
- [ ] Richiedi il magic link per la tua email, verifica che arrivi e funzioni

### Giorno della demo

**Setup device**

- [ ] Carica il telefono al 100%
- [ ] Apri `https://campus-echoes.filibertocanino.it` in Chrome (non Safari, non Firefox)
- [ ] Accedi con magic link (atterra su `/app`)
- [ ] Blocca la rotazione schermo in verticale

**T1 - Conversazione vocale** (`/task1`)

- [ ] Tap microfono -> concedi permesso microfono (una sola volta)
- [ ] Chiedi: "cosa e' successo all'Aula De Donato?"
- [ ] Verifica: risposta in italiano, TTS si sente, CitationChip appare
- [ ] Chiedi follow-up vocale: "dimmi di piu' sugli anni 2010"
- [ ] Verifica: sistema mantiene il contesto, risposta coerente

**T2 - QR Point-and-Ask** (`/task2`)

- [ ] Tap "Scansiona" -> concedi permesso camera (una sola volta)
- [ ] Punta la camera su un QR code stampato (luce sufficiente, a ~20-30cm)
- [ ] Verifica: badge spazio appare, TTS annuncia l'evento
- [ ] Chiedi vocalmente: "quando e' successo esattamente?"
- [ ] Verifica: risposta ancorata all'episodio scansionato

**T3 - NFT Artifact** (`/task3`)

- [ ] Tap "Inquadra" -> A-Frame carica (~3s), concedi camera se richiesto
- [ ] Punta su targa `nft_de_donato` (ambiente con luce sufficiente, no riflessi)
- [ ] Verifica: badge "Aula De Donato" appare, TTS avvia deep-dive
- [ ] Chiedi follow-up vocale: "racconta la storia completa"
- [ ] Cambia targa -> verifica reset e nuovo deep-dive automatico

### Fallback se qualcosa non va

| Problema | Soluzione rapida |
|---|---|
| TTS muto al primo messaggio | Tappa lo schermo di nuovo (user gesture) |
| QR non decodificato | Aumenta luce, avvicina, usa il bottone "Inserisci manualmente" |
| NFT non riconosciuto dopo 3s | Si apre la lista manuale dei 3 spazi - seleziona da li' |
| 503 "modello non ha risposto" | Riprova (grok-4-20-reasoning e' un reasoning model, a volte >25s) |
| Camera nera su A-Frame | Reload pagina (WebGL context perso - raro) |

---

## Limiti noti

- **iOS / Safari**: Web Speech API ASR non disponibile. Demo su Android Chrome.
- **grok-4-20-reasoning**: reasoning model lento (media 15-25s). Il timeout del Worker
  e' 25s; se scade, l'UI mostra "503 - Riprova". Per tempi garantiti usa
  `LLM_PROVIDER=azure-openai` con `AZURE_OPENAI_DEPLOYMENT=gpt-4o-mini`.
- **NFT binary markers**: i file `.fset/.fset3/.iset` in `public/nft-markers/` devono
  essere riaddestratti sulle SVG attuali via carnaux.github.io/NFT-Marker-Creator/.
  I file presenti si riferiscono a immagini precedenti.
- **Thumbnail episodi**: `image_url` in D1 e' NULL per tutti gli episodi finche' non
  viene eseguita la migration `0005_image_url.sql` con URL Gamma reali. Le CitationChip
  mostrano solo testo/snippet.
