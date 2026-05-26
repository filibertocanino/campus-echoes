// Slot filling: parsa una frase utente e arricchisce il referent multidimensionale.
// QR/NFT settano spatial/episode da vision; useFusion estrae temporal dalla voice.

// mita://episode/<episode_id>/<space_id>
const QR_EPISODE_PATTERN = /^mita:\/\/episode\/(cm_[a-f0-9]+)\/([a-z]{2,4}_[a-z0-9_]+)$/

const toDecade = (year: number) => {
  const start = Math.floor(year / 10) * 10
  return { year_from: start, year_to: start + 9 }
}

const DECADE_PATTERNS: Array<{ re: RegExp, range: (m: RegExpMatchArray) => { year_from: number, year_to: number } }> = [
  { re: /negli anni\s*['']?(\d{2})\b/i, range: m => decadeFromShort(m[1]) },
  { re: /anni\s*(\d{4})\b/i, range: m => ({ year_from: Number(m[1]), year_to: Number(m[1]) + 9 }) },
  { re: /(\d{4})\s*[-–]\s*(\d{4})/, range: m => ({ year_from: Number(m[1]), year_to: Number(m[2]) }) },
  { re: /\bnel\s+(\d{4})\b/i, range: m => toDecade(Number(m[1])) },
]

function decadeFromShort(short: string): { year_from: number, year_to: number } {
  const n = Number(short)
  // 00-30 → 2000s; 40-99 → 1900s. Rough heuristic, sufficient per la demo.
  const century = n <= 30 ? 2000 : 1900
  const start = century + Math.floor(n / 10) * 10
  return { year_from: start, year_to: start + 9 }
}

export interface ParsedSlots {
  temporal?: { year_from: number, year_to: number }
}

export interface SpatialSlot { space_id?: string; campus_area?: string; human_label: string }

export interface QrEpisodePayload { episodeId: string; spaceId: string }

export function parseQrPayload(payload: string): QrEpisodePayload | null {
  const m = QR_EPISODE_PATTERN.exec(payload.trim())
  return m ? { episodeId: m[1], spaceId: m[2] } : null
}

export function parseVoiceSlots(transcript: string): ParsedSlots {
  const out: ParsedSlots = {}

  for (const { re, range } of DECADE_PATTERNS) {
    const m = re.exec(transcript)
    if (m) {
      out.temporal = range(m)
      break
    }
  }

  return out
}

// Estrae riferimento a spazio/campus dal testo; richiede la lista spazi dal DB.
export function parseSpatialSlot(
  transcript: string,
  spaces: { space_id: string; human_label: string; campus_area: string }[],
): SpatialSlot | null {
  const lower = transcript.toLowerCase()
  // Controllo campus prima (piu' generico)
  if (/\bbovisa\b/.test(lower)) return { campus_area: 'Bovisa', human_label: 'Bovisa' }
  if (/\bleonardo\b/.test(lower) && !/da vinci/i.test(lower)) return { campus_area: 'Leonardo', human_label: 'Campus Leonardo' }
  // Poi spazi specifici (ordina per lunghezza label: match piu' lungo prima)
  const sorted = [...spaces].sort((a, b) => b.human_label.length - a.human_label.length)
  for (const s of sorted) {
    const words = s.human_label.toLowerCase().split(/\s+/).filter(w => w.length > 3)
    if (words.length > 0 && words.every(w => lower.includes(w))) {
      return { space_id: s.space_id, campus_area: s.campus_area, human_label: s.human_label }
    }
  }
  return null
}

export function useFusion() {
  return { parseQrPayload, parseVoiceSlots, parseSpatialSlot }
}
