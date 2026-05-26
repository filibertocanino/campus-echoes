# NFT Marker Files

Questa directory ospita i file binari generati dal training NFT di AR.js.
Per ogni artefatto servono 3 file: `<nft_id>.fset`, `<nft_id>.fset3`, `<nft_id>.iset`.

## Come generarli

1. Apri https://carnaux.github.io/NFT-Marker-Creator/ nel browser
2. Carica l'immagine SVG/PNG corrispondente da `assets/nft-markers/images/`
   (converti SVG → PNG ad alta risoluzione ≥1200px prima di uploadare)
3. Clicca Generate - attendi il processing (può durare 1-2 minuti)
4. Scarica i 3 file output e rinominali con l'nft_id corretto
5. Metti i file in questa directory

## Artefatti da trainare

| nft_id | Immagine sorgente | Episodio |
|---|---|---|
| `nft_targa_de_donato` | `images/nft_targa_de_donato.svg` | `cm_a01dedonato01` |
| `nft_locandina_echoes` | `images/nft_locandina_echoes.svg` | `cm_b03cripta0003` |
| `nft_logo_bovisa_sound` | `images/nft_logo_bovisa_sound.svg` | `cm_c02atriobov02` |

## Struttura attesa

```
nft-markers/
  nft_targa_de_donato.fset
  nft_targa_de_donato.fset3
  nft_targa_de_donato.iset
  nft_locandina_echoes.fset
  nft_locandina_echoes.fset3
  nft_locandina_echoes.iset
  nft_logo_bovisa_sound.fset
  nft_logo_bovisa_sound.fset3
  nft_logo_bovisa_sound.iset
```

## Nota demo

Finché questi file non sono presenti, la scena AR.js carica ma non rileva marker.
Il fallback manuale (dropdown artefatti) appare dopo 8 secondi e permette di
dimostrare il flusso P6 + TTS anche senza marker stampati.
