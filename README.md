# Digiclub

Comunicazioni, allenamenti e condizione dei giocatori di un club di calcio in una sola webapp, con una vista diversa per ogni ruolo.

![La pagina dell'allenatore: chi è disponibile, la fatica segnalata e i prossimi impegni](docs/immagini/allenatore.png)

## Da dove nasce

Un giocatore sente un fastidio in settimana e l'allenatore lo scopre la domenica, durante il riscaldamento. L'orario del ritrovo cambia, ma l'avviso è già finito in alto nella chat, sopra decine di altri messaggi.

Digiclub è una demo costruita intorno a queste due situazioni.

![Dal telefono: il giocatore segnala un fastidio, il fisioterapista lo riceve e l'allenatore vede che il giocatore è a rischio](docs/immagini/segnalazione.png)

Dopo l'allenamento il giocatore risponde a due domande. Il fisioterapista riceve zona e intensità del fastidio, mentre l'allenatore vede solo che il giocatore è a rischio: il motivo medico resta riservato.

Una comunicazione importante rimane in cima finché chi la riceve non preme "Ho letto". Chi l'ha inviata vede chi manca e può sollecitare solo loro.

## Cosa provare

Dalla pagina iniziale partono due percorsi guidati, circa due minuti l'uno. In alternativa si entra con uno dei dieci ruoli, dal direttore sportivo al giocatore, e si esplora liberamente: convocazioni, area medica, dati GPS, schede con 38 esercizi.

Nome e colore del club si cambiano con un link, per esempio `?club=Real%20Borgo&colore=7A1432`.

## Scelte tecniche

React 19, TypeScript e Vite. Grafici, componenti e stili sono scritti da zero: nell'interfaccia, di terzi ci sono solo le icone e il carattere.

- I permessi stanno in un punto solo, [`vista.ts`](src/dominio/vista.ts), e le pagine ricevono dati già filtrati. Un test controlla per ognuna delle 32 persone del club che i dettagli medici arrivino solo a chi può leggerli.
- Le regole in [`src/dominio`](src/dominio) sono funzioni pure, indipendenti da React. Prendono lo stato e ne restituiscono uno nuovo.
- Il salvataggio nel browser passa da una [piccola interfaccia](src/archivio/archivio.ts), pensata per essere sostituita da un server.
- I test sono 378 su regole e pagine, più 37 nel browser con Playwright. Questi ultimi aprono il menu di ogni ruolo a tre larghezze, dal telefono al PC.

## Avvio

Serve Node.js 20.19, 22.13 o una versione più recente.

```bash
npm install
npm run dev
```

| Comando | Cosa fa |
|---|---|
| `npm test` | Esegue i test su regole e pagine |
| `npm run e2e` | Esegue i test nel browser (usa Microsoft Edge) |
| `npm run build` | Crea in `dist` i file per un hosting statico |

## Limiti

Club, persone e dati sono inventati, e la data è ferma al 17 dicembre 2026. Tutto vive nel browser: due dispositivi non si scambiano dati e chi è esperto può aggirare i permessi, quindi non vanno inseriti dati veri. Anche i consigli sugli esercizi sono dimostrativi.

Una versione reale avrebbe bisogno di account, permessi controllati dal server e una gestione dei dati sanitari conforme al GDPR.

## Licenze

I materiali di terzi sono elencati in [LICENZE.md](LICENZE.md).
