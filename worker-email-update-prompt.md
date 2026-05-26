# Prompt per l'agente: aggiornamento worker email magic link

## Contesto

Il worker Cloudflare all'endpoint `POST /send-magic-link` riceve questo payload JSON:

```json
{
  "to": "user@example.com",
  "magic_link": "https://campus-echoes.filibertocanino.it/access?token=...",
  "expires_in_hours": 24,
  "guide_url":     "https://campus-echoes.filibertocanino.it/beta-guide.html",
  "locandine_url": "https://campus-echoes.filibertocanino.it/locandine.pdf",
  "targhe_url":    "https://campus-echoes.filibertocanino.it/targhe.pdf"
}
```

Il worker deve inviare un'email transazionale (via Brevo API o il provider configurato) con questo contenuto aggiornato.

## Modifiche richieste al template email

### Oggetto

```
Accedi a Campus Echoes - il tuo link e' pronto
```

### Corpo HTML

Struttura in ordine:

1. **Intestazione** - breve, senza fronzoli:
   ```
   Ciao,
   il tuo link per testare Campus Echoes e' pronto.
   ```

2. **CTA principale** - pulsante grande e visibile:
   ```
   [Apri Campus Echoes]  <- link a magic_link
   ```
   Testo sotto il pulsante: "Valido per 24 ore."

3. **Cosa trovi nell'app** - paragrafo breve:
   ```
   Campus Echoes e' un prototipo che racconta la memoria storica degli spazi 
   del Politecnico di Milano attraverso voce e fotocamera.
   Puoi esplorare 14 episodi reali dal 2009 al 2024.
   Ci sono tre modi di usarlo (T1, T2, T3) - ti chiedo di provarne almeno uno 
   e di compilare il questionario dopo.
   ```

4. **Materiali per il test** - tre link in evidenza:
   ```
   Prima di iniziare:
   
   - Guida rapida (apri su PC e tieni a portata di mano):
     [Guida per beta tester]  <- link a guide_url
   
   - Locandine con QR code per T2 (apri su PC, usa l'app dal telefono):
     [Locandine - Campus Echoes]  <- link a locandine_url
   
   - Targhe campus per T3 (apri su PC, usa l'app dal telefono):
     [Targhe AR - Campus Echoes]  <- link a targhe_url
   ```

5. **Questionario** - in evidenza, con tono diretto:
   ```
   Dopo ogni task che provi, compila il questionario:
   
   [Compila il questionario]  <- link a QUESTIONNAIRE_URL
   
   Bastano 2-3 minuti per task. Puoi compilarlo man mano, 
   non serve aspettare di aver completato tutto.
   ```

6. **Footer minimo**:
   ```
   Campus Echoes - Politecnico di Milano - MITA 2025-26
   Filiberto Canino
   ```

### Note implementative

- `QUESTIONNAIRE_URL` e' la variabile d'ambiente con il link al form di feedback (Google Form, Typeform, ecc.) - va configurata nel worker come env var o passata nel payload come campo `questionnaire_url` aggiuntivo.
- Il tono deve essere diretto e informale, niente marketing.
- Nessuna raccomandazione su browser o dispositivo.
- Nessun invito a scrivere email - solo il questionario.
- Se il provider email supporta testo plain, usa una versione text/plain equivalente senza HTML.

### Corpo plain text (fallback)

```
Ciao,

il tuo link per testare Campus Echoes e' pronto:
{{ magic_link }}
Valido per 24 ore.

---

MATERIALI:

Guida rapida: {{ guide_url }}
Locandine QR (per T2, aprile su PC): {{ locandine_url }}
Targhe AR (per T3, aprile su PC): {{ targhe_url }}

Apri i PDF su un computer o tablet, poi usa l'app dal telefono 
puntando la camera sullo schermo.

---

QUESTIONARIO:

Dopo ogni task che provi, compila il questionario (2-3 min):
{{ questionnaire_url }}

Puoi compilarlo man mano, non serve aspettare di finire tutto.

---

Campus Echoes - Politecnico di Milano - MITA 2025-26
Filiberto Canino
```
