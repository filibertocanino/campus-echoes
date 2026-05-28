# QR codes per Task 2

3 QR code da generare e stampare. Ogni QR codifica un payload semplice che il frontend deserializza per impostare `referent.spatial.space_id`.

## Payload

| File da generare | Payload (testo da encodare) | Mappa a `space_id` |
|---|---|---|
| `qr_leo_de_donato.svg` | `mita://space/leo_de_donato` | `leo_de_donato` |
| `qr_leo_cripta.svg` | `mita://space/leo_cripta_trifoglio` | `leo_cripta_trifoglio` |
| `qr_bov_atrio.svg` | `mita://space/bov_atrio_b14` | `bov_atrio_b14` |

Schema URI custom: `mita://space/<space_id>`. Il frontend (in `task2.vue` o composable `useReferentTracker`) parsa il payload con regex `^mita:\/\/space\/([a-z]{2,4}_[a-z0-9_]+)$` e setta lo stato spaziale.

## Come generarli

Opzione A - npm package (consigliata, deterministico):

```bash
npm install -g qrcode
qrcode "mita://space/leo_de_donato" -o qr_leo_de_donato.svg --type svg --margin 2 --width 400
qrcode "mita://space/leo_cripta_trifoglio" -o qr_leo_cripta.svg --type svg --margin 2 --width 400
qrcode "mita://space/bov_atrio_b14" -o qr_bov_atrio.svg --type svg --margin 2 --width 400
```

Opzione B - generatore online (es. qrcode-monkey, qr-code-generator.com), error correction level **H** (high), formato SVG, margin almeno 2 moduli.

## Stampa

A4, un QR per pagina, dimensione minima 12 × 12 cm per garantire riconoscimento da ~50 cm di distanza con webcam laptop o camera mobile. Stampa con margine bianco di 2 cm intorno al QR per evitare interferenze con lo sfondo.

## Lettura nel prototipo

AR.js supporta nativamente il `Barcode preset` ma è limitato (solo numeri 0-63). Per QR arbitrari usa `jsqr` come fallback puro:

```bash
npm install jsqr
```

Pipeline: `getUserMedia` → canvas frame → `jsqr(imageData, w, h)` → match regex → set referent. AR.js gestisce comunque l'overlay 3D una volta che il referente è agganciato (passi space_id ad A-Frame come custom marker).

In alternativa, per una demo solo "mobile-first", `mind-ar.js` ha un image tracking più affidabile ma esce dallo stack del corso. **Restare su AR.js + jsqr.**

## Test rapido

Stampa un QR, aprilo davanti alla webcam, verifica in console che il regex matcha e che `referent.spatial.space_id` venga settato al valore atteso.
