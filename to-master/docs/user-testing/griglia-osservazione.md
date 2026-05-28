# Griglia di Osservazione - Facilitatore
**User Testing Campus Echoes** | Fase F | MITA a.y. 2025-26

*Documento a uso esclusivo del facilitatore. Non mostrare al partecipante.*

---

## Setup sessione

| Campo | Valore |
|-------|--------|
| Partecipante # | |
| Data e ora | |
| Luogo | |
| Facilitatore | |
| Dispositivo usato | |
| Modalita' targa/locandina (schermo / stampa) | |
| Condizioni illuminazione (buona / scarsa / variabile) | |
| Rumore ambiente (silenzioso / moderato / rumoroso) | |
| Note setup (es. permessi camera gia' concessi, problemi connessione) | |

---

## Task 1 - Conversational Exploration

### Metriche di performance

| Metrica | Valore |
|---------|--------|
| Ora inizio | |
| Ora fine | |
| Durata totale (min:sec) | |
| N. query vocali inviate | |
| N. query testuali inviate | |
| N. aiuti forniti dal facilitatore | |
| Fallback voce → testo attivato? (si'/no) | |
| Il partecipante ha usato le suggestion chip? (si'/no/N.R.) | |

### Citazioni Wayback

| Evento | Note |
|--------|------|
| Ha notato i citation chip? (si'/no/dopo suggerimento) | |
| Ha cliccato un link Wayback? (si'/no) | |
| Commento verbale sulla fonte (se presente) | |

### Long tail conversazionale - frasi/intenti inattesi

*Annotare le query o i comportamenti che il sistema non ha gestito bene o in modo inaspettato.*

| # | Frase/azione del partecipante | Risposta del sistema | Reazione del partecipante | Gravita' (1-3) |
|---|-------------------------------|----------------------|--------------------------|----------------|
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |
| 4 | | | | |

*Gravita': 1 = lieve (ha continuato senza problemi), 2 = media (confuso ma si e' ripreso), 3 = bloccante (ha smesso o chiesto aiuto)*

### Input non previsti che hanno causato errori

| # | Input | Errore osservato (ASR sbagliato / retrieval vuoto / risposta off-topic / altro) | Note |
|---|-------|---------------------------------------------------------------------------------|------|
| 1 | | | |
| 2 | | | |
| 3 | | | |

### Punti di frizione osservati

| Momento | Descrizione comportamento | Durata frizione |
|---------|--------------------------|-----------------|
| | | |
| | | |

### Quote testuali rilevanti

*(Verbalizzazioni spontanee del partecipante durante il task - "think aloud" o commenti)*

```
"


"

"


"
```

### Note generali T1

```



```

---

## Task 2 - Point & Ask (QR code)

### Metriche di performance

| Metrica | Valore |
|---------|--------|
| Ora inizio | |
| Ora fine | |
| Durata totale (min:sec) | |
| Locandina usata (ID episodio se disponibile) | |
| N. tentativi prima del riconoscimento QR | |
| Tempo dal puntamento al riconoscimento QR (sec) | |
| QR riconosciuto? (si' / no / dopo aggiustamento) | |
| N. aiuti forniti | |
| Fallback attivato (selezione manuale)? (si'/no) | |
| Se fallback: GPS ha ordinato la lista? (si'/no/N.R.) | |
| N. domande vocali di follow-up | |
| N. query testuali | |

### Sequenza eventi al riconoscimento QR

*(Spuntare nella sequenza in cui sono accaduti)*

- [ ] QR riconosciuto (badge spazio appare in top bar)
- [ ] Risposta automatica `qr_scan` inviata dal sistema
- [ ] Audio TTS avviato automaticamente
- [ ] Partecipante ha aspettato la fine del TTS prima di parlare
- [ ] Partecipante ha interrotto il TTS parlando sopra
- [ ] Partecipante ha fatto follow-up vocale coerente con l'episodio
- [ ] Partecipante ha fatto follow-up non coerente / confuso con il contesto

### Comportamento camera

| Aspetto | Note |
|---------|------|
| Distanza tenuta dalla locandina (troppo vicina / corretta / troppo lontana) | |
| Luce sufficiente? | |
| Mano ferma o tremante? | |
| Angolazione (frontale / angolata) | |

### Long tail conversazionale

| # | Frase/azione | Risposta sistema | Reazione | Gravita' (1-3) |
|---|-------------|-----------------|----------|----------------|
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |

### Input non previsti → errori

| # | Input | Errore | Note |
|---|-------|--------|------|
| 1 | | | |
| 2 | | | |

*(Tipi attesi: trascrizione ASR errata in italiano, QR non riconosciuto per luce, domanda fuori contesto che rompe il referent episodio, utente che chiede info su spazio diverso da quello scansionato)*

### Citazioni Wayback - T2

| Ha notato citation chip? | Ha cliccato? | Commento verbale |
|--------------------------|--------------|-----------------|
| | | |

### Quote testuali rilevanti T2

```
"


"

"


"
```

### Note generali T2

```



```

---

## Task 3 - Point Artifact (NFT AR)

### Metriche di performance

| Metrica | Valore |
|---------|--------|
| Ora inizio | |
| Ora fine | |
| Durata totale (min:sec) | |
| Targa usata (nft_de_donato / nft_leonardo / nft_bovisa) | |
| N. tentativi prima del riconoscimento | |
| Tempo dal puntamento alla confidence >= 0.8 (sec) | |
| Targa riconosciuta? (si' / no / fallback) | |
| Confidence massima osservata (badge %) | |
| N. aiuti forniti | |
| Fallback manuale attivato? (si'/no) | |
| N. domande vocali di follow-up | |

### Sequenza eventi al riconoscimento NFT

*(Spuntare nella sequenza)*

- [ ] Targa puntata - indicatore "●" appare in top bar
- [ ] Badge confidence visibile (XX%)
- [ ] Confidence >= 80% raggiunta - auto-confirm
- [ ] Risposta automatica `nft_scan` inviata
- [ ] Audio TTS avviato automaticamente
- [ ] Partecipante ha aspettato la fine del TTS prima di parlare
- [ ] Partecipante ha interrotto il TTS o parlato sopra
- [ ] Partecipante ha fatto follow-up vocale coerente

Se NON riconosciuto:
- [ ] "Not detected" prompt apparso dopo ~5s
- [ ] Partecipante ha usato selezione manuale
- [ ] Risposta `space_select` auto-inviata
- [ ] Partecipante non ha capito come procedere → blocco

### Comportamento camera T3

| Aspetto | Note |
|---------|------|
| Distanza dalla targa | |
| Luce ambiente | |
| Stabilita' della camera | |
| Angolazione rispetto alla targa | |
| Riflessi sullo schermo (se targa su display)? | |

### Long tail conversazionale T3

| # | Frase/azione | Risposta sistema | Reazione | Gravita' (1-3) |
|---|-------------|-----------------|----------|----------------|
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |

### Input non previsti → errori T3

| # | Input | Errore | Note |
|---|-------|--------|------|
| 1 | | | |
| 2 | | | |

*(Tipi attesi: marker non riconosciuto per illuminazione scarsa, utente che chiede di spazio diverso dalla targa inquadrata, ASR in italiano confuso dal rumore, confidence che fluttua e genera conferme multiple)*

### Citazioni Wayback - T3

| Ha notato citation chip? | Ha cliccato? | Commento verbale |
|--------------------------|--------------|-----------------|
| | | |

### Quote testuali rilevanti T3

```
"


"

"


"
```

### Note generali T3

```



```

---

## Riepilogo sessione

### Completamento task

| Task | Esito | SEQ (1-7) | Aiuti |
|------|-------|-----------|-------|
| T1 - Conversational | autonomo / aiuto / non completato | | |
| T2 - QR Point & Ask | autonomo / aiuto / non completato | | |
| T3 - NFT Artifact | autonomo / aiuto / non completato | | |

### Sintesi problemi critici osservati

*(Compilare a fine sessione - max 5 issue ordinati per gravita')*

| # | Problema | Task | Gravita' (1-3) | Frequenza (1 volta / ricorrente) |
|---|----------|------|----------------|----------------------------------|
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |
| 4 | | | | |
| 5 | | | | |

### Pattern long tail da segnalare per iterazione

*(Frasi/comportamenti inattesi che si sono ripetuti o che indicano un gap nel sistema)*

```



```

### Impressione generale facilitatore

*(Libera - utile per la fase di analisi qualitativa)*

```



```

---

## Checklist fine sessione

- [ ] Questionario partecipante completato e raccolto
- [ ] SUS compilato (10 item)
- [ ] Punteggio SUS calcolato: `_____`
- [ ] Quote testuali rilevanti annotate
- [ ] Long tail e input errati documentati
- [ ] Note citazioni Wayback registrate
- [ ] Eventuali screenshot di errori salvati
- [ ] File griglia salvato con ID partecipante nel nome (es. `griglia-P1.md`)

---

*Documento uso interno facilitatore - non distribuire ai partecipanti.*
*Campus Echoes | Fase F User Testing | MITA 2025-26 | Filiberto Canino*
