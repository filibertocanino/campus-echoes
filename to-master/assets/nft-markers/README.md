# NFT markers per Task 3

3 artefatti fisici da stampare e trainare con AR.js NFT Marker Creator.

## Artefatti

| `nft_id` | File SVG | Mappa a | Etichetta UI |
|---|---|---|---|
| `nft_de_donato` | `images/nft_de_donato.svg` | `space_id: leo_de_donato` | Aula De Donato |
| `nft_leonardo`  | `images/nft_leonardo.svg`  | `campus_area: Leonardo`  | Campus Leonardo |
| `nft_bovisa`    | `images/nft_bovisa.svg`    | `campus_area: Bovisa`    | Campus Bovisa |

## Pipeline di training

1. **Stampa** ogni SVG in A4 colore, fronte non lucida (riduce riflessi).
   - Margini 1 cm, stampa a piena pagina
   - Minimo 300 dpi

2. **Train** con NFT Marker Creator di AR.js:
   - Tool: https://carnaux.github.io/NFT-Marker-Creator/
   - Upload PNG esportato dall'SVG (converti con Inkscape o browser print-to-PNG)
   - Click Generate - attendi il processing
   - Scarica i 3 file per marker: `<nft_id>.fset`, `<nft_id>.fset3`, `<nft_id>.iset`

3. **Copia** i 9 file (3 per marker) in `prototype/frontend/public/nft-markers/`:
   ```
   nft_de_donato.fset  nft_de_donato.fset3  nft_de_donato.iset
   nft_leonardo.fset   nft_leonardo.fset3   nft_leonardo.iset
   nft_bovisa.fset     nft_bovisa.fset3     nft_bovisa.iset
   ```

4. **Commit** i file nel repo.

## Note per il training

- Le SVG hanno gia' bordi, testi e pattern ad alto contrasto: buona densita' di feature points.
- Se il trainer segnala "too few keypoints" aumenta la risoluzione PNG di esportazione (aim: 2480x3508px).
- Il blocco tipo-QR nell'angolo inferiore sinistro di ogni SVG serve da anchor di feature points.

## Limiti noti

- NFT tracking richiede buona illuminazione e camera stabile.
- Android Chrome consigliato (iOS Safari ha supporto WebXR limitato).
- Se nessun NFT viene riconosciuto entro 5s appare il fallback manuale con GPS sort.
