# Dashboard per club di calcio, demo

Una webapp dimostrativa che riunisce in un solo posto comunicazioni, allenamenti, area medica e dati di un club. Club, persone e dati sono inventati.

Mostra come risolvere due problemi comuni:

1. **Il fastidio che nessuno sapeva.** Il giocatore lo segnala dopo l'allenamento. Il fisioterapista lo riceve subito e l'allenatore vede la disponibilità aggiornata, senza il motivo medico.
2. **Il messaggio finito troppo in alto.** Una comunicazione importante resta in cima finché non si preme "Ho letto". Chi la invia sa chi manca e può sollecitare.

Dalla pagina iniziale si seguono i due percorsi guidati oppure si entra con uno dei dieci ruoli.

## Avvio

Serve Node.js 20 o successivo.

```powershell
npm install
npm run dev
```

Altri comandi:

| Comando | Cosa fa |
|---|---|
| `npm run build` | Crea in `dist` i file pronti per qualsiasi hosting statico |
| `npm run preview` | Apre in locale la versione creata da `build` |
| `npm test` | Prova regole, permessi e pagine |
| `npm run e2e` | Prova i percorsi e ogni ruolo in Microsoft Edge |

## Mostrarla a un club

"Personalizza la demo", nella pagina iniziale o nel menu, cambia nome e colore e crea un link da inviare, per esempio `?club=Real%20Borgo&colore=7A1432`. Lo stemma resta generico: usare quello vero richiede il permesso del club.

## Come è fatta

React, TypeScript e Vite, senza server.

- `src/dominio`: le regole. Chi vede cosa, chi scrive a chi, cosa succede a ogni azione. `vista.ts` produce i dati già filtrati per chi guarda.
- `src/dati`: i dati inventati e il catalogo degli esercizi.
- `src/archivio`: il salvataggio nel browser, sostituibile con un server.
- `src/pagine`, `src/ui`, `src/stile`: le schermate.
- `src/percorsi`: i percorsi guidati.
- `src/figure`: le figure animate degli esercizi. Sono facoltative: un esercizio senza figura resta completo.

La data della demo è ferma a giovedì 17 dicembre 2026, così i dati restano coerenti in qualsiasi giorno la si apra.

Progetto e piano di lavoro sono in `docs/superpowers`.

## Limiti

- **I permessi sono dimostrativi.** Tutti i dati sono nel browser e una persona esperta può leggerli. Non inserire mai dati veri.
- Ogni dispositivo ha la sua copia: due telefoni non si scambiano dati.
- Le notifiche sono solo dentro l'applicazione. I video non sono inclusi.
- Gli accorgimenti degli esercizi sono dimostrativi e vanno controllati da un preparatore prima di un uso reale.

## Per una versione reale

Servono account e controlli dei permessi sul server, protezione e consensi per i dati sanitari secondo il GDPR (con attenzione ai minorenni), notifiche sul telefono e collegamento ai sistemi GPS.

## Licenze

I materiali di terzi sono elencati in [LICENZE.md](LICENZE.md). Le immagini del dataset di esercizi appartengono a Gym visual e non sono incluse.
