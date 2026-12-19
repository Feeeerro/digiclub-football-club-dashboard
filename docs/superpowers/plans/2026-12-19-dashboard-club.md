# Dashboard per club di calcio (demo): piano di implementazione

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Una webapp dimostrativa, senza server, in cui dieci ruoli di un club inventato si scambiano comunicazioni e dati con permessi diversi, e due percorsi guidati mostrano i problemi risolti.

**Architecture:** Regole di dominio come funzioni pure `(stato, attoreId, dati) => nuovoStato`. Una sola funzione, `vistaPer(stato, personaId)`, produce i dati già filtrati per chi guarda, e le pagine leggono solo quella. Lo stato si salva nel browser dietro l'interfaccia `Archivio`, sostituibile in futuro da un server.

**Tech Stack:** React, TypeScript (strict), Vite, react-router-dom (HashRouter), `@fontsource-variable/archivo`, `@phosphor-icons/react`, CSS semplice con variabili. Test: Vitest, Testing Library, Playwright con Edge già installato (`channel: 'msedge'`).

**Spec:** `docs/superpowers/specs/2026-12-19-dashboard-club-design.md`, con le bozze `2026-12-19-bozza-stile-maglia.html` (usare solo lo stile B) e `2026-12-19-bozza-schede.html` nella stessa cartella.

## Global Constraints

- Testi dell'interfaccia in italiano semplice. "Demo con dati inventati" sempre visibile.
- Orologio: parte da `2026-12-17T15:40`, ogni azione aggiunge un minuto. Partita `2026-12-20T14:30`. Mai usare `new Date()` senza argomenti nel codice dell'app.
- Date come stringhe locali `YYYY-MM-DDTHH:mm`.
- Da 360 px in su senza scorrimento orizzontale. Testo base 16 px su telefono, controlli di almeno 44 px, contrasto almeno 4,5:1.
- Lo stato di un giocatore ha sempre icona e testo, mai solo colore.
- Nessuna richiesta a servizi esterni, nessun cookie, nessun tracciamento. Caratteri inclusi nel progetto.
- Nessuna immagine del dataset esercizi: né copiata né collegata.
- I dettagli medici (zona, lato, intensità, nota, motivo della visita, terapia, diario) non compaiono mai a staff tecnico, dirigenza o altri giocatori, notifiche comprese.
- Le pagine in `src/pagine` non importano da `src/dati` e non leggono `StatoApp`: usano `vista`.
- Movimento disattivato con `prefers-reduced-motion`.

## Review Focus

1. **Doppio tocco su Invia o Conferma:** parte una sola comunicazione o un solo questionario (Task 3, 4, 7).
2. **Link personalizzato malformato** (`?club=<img…>&colore=zzz`, nome di 200 caratteri): nome mostrato come testo e tagliato a 40 caratteri, colore predefinito, pagina intatta (Task 13).
3. **Ricarica o tasto Indietro durante un percorso guidato:** il percorso riprende dal passo corrente oppure si può uscire, mai una pagina bloccata (Task 10).
4. **Segnalazione di un giocatore già fermo:** resta fermo e conserva la data di rientro, ma il fisioterapista riceve comunque la segnalazione (Task 4).
5. **Indirizzo di una pagina non permessa al ruolo corrente,** per esempio dopo un cambio di ruolo: si torna a "Oggi" con un messaggio, non compaiono dati né una pagina bianca (Task 6).

## Struttura dei file

```
src/
  dominio/   tipi.ts  orologio.ts  permessi.ts  vista.ts  notifiche.ts
             comunicazioni.ts  allenamenti.ts  medica.ts  convocazioni.ts  schede.ts  misure.ts
  dati/      iniziale.ts  persone.ts  comunicazioni.ts  sedute.ts  medica.ts  misure.ts  analisi.ts  catalogo.json
  archivio/  archivio.ts
  stato/     AppProvider.tsx
  ui/        Guscio.tsx  menu.ts  Riquadro.tsx  StatoGiocatore.tsx  NumeroMaglia.tsx  Campana.tsx  Grafico.tsx  formato.ts
  pagine/    Inizio  Oggi  Comunicazioni  Spazio  Allenamenti  AreaMedica  Squadra  SchedaGiocatore
             Convocazioni  Schede  Dati  Analisi  Andamento  Crediti  (.tsx)
  percorsi/  percorsi.ts  BarraPercorso.tsx
  club/      club.ts  Personalizza.tsx
  figure/    pose.ts  Figura.tsx
  stile/     base.css  componenti.css
e2e/         percorsi.spec.ts  ruoli.spec.ts
scripts/     estrai-esercizi.mjs
```

I test unitari stanno accanto al file che provano (`permessi.test.ts`).

---

### Task 1: Progetto, tipi e dati iniziali

**Files:** Create `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `.gitignore` (include `node_modules`, `dist`, `.superpowers`, `test-results`), `src/main.tsx`, `src/dominio/tipi.ts`, `src/dominio/orologio.ts`, `src/dati/*` tranne `catalogo.json`. Test `src/dati/iniziale.test.ts`, `src/dominio/orologio.test.ts`.

**Interfaces, Produces:** i tipi seguenti, `statoIniziale(): StatoApp`, `avanza(s: StatoApp): StatoApp`, `ORA_INIZIALE`, `VERSIONE = 1`.

```ts
type RuoloId = 'ds'|'tm'|'allenatore'|'vice'|'all-portieri'|'preparatore'|'analyst'|'fisio'|'capitano'|'giocatore'
type AreaId = 'dirigenza'|'tecnica'|'medica'|'spogliatoio'
type Reparto = 'portieri'|'difensori'|'centrocampisti'|'attaccanti'
type Gruppo = 'squadra'|'portieri'|'staff-tecnico'|'area-medica'|'dirigenza'|'tutti'
type Disponibilita = 'disponibile'|'a-rischio'|'fermo'
interface Persona { id: string; nome: string; cognome: string; ruolo: RuoloId; area: AreaId; numero?: number; reparto?: Reparto }
type Destinazione = { tipo: 'persona'; id: string } | { tipo: 'gruppo'; gruppo: Gruppo }
interface Risposta { id: string; autoreId: string; filoDi: string; testo: string; inviata: string } // filoDi = destinatario a cui appartiene lo scambio
interface Comunicazione { id: string; mittenteId: string; destinazione: Destinazione; oggetto: string; testo: string; importante: boolean; inviata: string; destinatari: string[]; copiaA: string[]; letture: Record<string, string>; sollecitata?: string; risposte: Risposta[] }
interface Messaggio { id: string; area: AreaId; autoreId: string; testo: string; inviata: string; rispostaA?: string }
interface Seduta { id: string; tipo: 'allenamento'|'impegno'|'partita'; titolo: string; inizio: string; durataMin: number; luogo: string; programma: string; partecipanti: 'squadra'|'portieri'|string[]; annullata?: boolean }
interface DatiFastidio { zona: string; lato: 'destro'|'sinistro'|'centrale'; intensita: 'lieve'|'media'|'forte'; nota: string }
interface Questionario { id: string; sedutaId: string; giocatoreId: string; fatica: number; compilato: string }
interface Segnalazione extends DatiFastidio { id: string; giocatoreId: string; creata: string; stato: 'aperta'|'in-gestione'|'chiusa' }
interface StatoFisico { giocatoreId: string; stato: Disponibilita; indicazione: string; rientro?: string; inAttesa: boolean }
interface Visita { id: string; giocatoreId: string; quando: string; motivo?: string }
interface NotaMedica { id: string; giocatoreId: string; tipo: 'terapia'|'diario'; testo: string; creata: string }
interface Convocazione { partitaId: string; convocati: string[]; portiereConsigliato?: string; pubblicata?: string }
interface Gps { giocatoreId: string; sedutaId: string; data: string; distanzaKm: number; altaVelocitaM: number; scatti: number; velocitaMax: number }
interface TestAtletico { id: string; giocatoreId: string; data: string; prova: 'salto'|'sprint30'|'resistenza'; valore: number }
interface VoceScheda { esercizioId: string; serie: number; quantita: number; unita: 'ripetizioni'|'secondi'; recuperoSec: number; nota: string }
interface Scheda { id: string; nome: string; tipo: 'palestra'|'pre-allenamento'|'pre-gara'; autoreId: string; assegnataA: string[]; voci: VoceScheda[]; fatti: Record<string, string[]> }
interface Analisi { id: string; autoreId: string; titolo: string; tema: 'avversaria'|'squadra'; condivisaCon: Gruppo; momenti: { minuto: string; testo: string }[]; campo: { x: number; y: number; nostra: boolean }[] }
interface Notifica { id: string; perId: string; testo: string; link: string; creata: string; letta: boolean }
interface StatoApp { versione: number; ora: string; contatore: number; persone: Persona[]; comunicazioni: Comunicazione[]; messaggi: Messaggio[]; sedute: Seduta[]; questionari: Questionario[]; segnalazioni: Segnalazione[]; statiFisici: StatoFisico[]; visite: Visita[]; noteMediche: NotaMedica[]; convocazione: Convocazione; gps: Gps[]; test: TestAtletico[]; schede: Scheda[]; analisi: Analisi[]; notifiche: Notifica[] }
```

Gli id nuovi si ricavano da `contatore`, così i risultati sono ripetibili.

- [ ] **Step 1:** Inizializza git e il progetto Vite, installa le dipendenze elencate sopra. Script: `dev`, `build` (`tsc -b && vite build`), `test` (`vitest run`), `e2e` (`playwright test`). `base: './'` in Vite.
- [ ] **Step 2: Scrivi i test che falliscono**

```ts
const s = statoIniziale()
test('rosa e staff', () => {
  const g = s.persone.filter(p => p.area === 'spogliatoio')
  const n = (r: Reparto) => g.filter(p => p.reparto === r).length
  expect([n('portieri'), n('difensori'), n('centrocampisti'), n('attaccanti')]).toEqual([3, 8, 8, 5])
  expect(g.filter(p => p.ruolo === 'capitano')).toHaveLength(1)
  expect(s.persone).toHaveLength(32)
  expect(new Set(g.map(p => p.numero)).size).toBe(24)
})
test('disponibilità di partenza 20, 2, 2 con Sartori disponibile', () => {
  const n = (d: Disponibilita) => s.statiFisici.filter(x => x.stato === d).length
  expect([n('disponibile'), n('a-rischio'), n('fermo')]).toEqual([20, 2, 2])
  expect(s.statiFisici.find(x => x.giocatoreId === 'sartori')!.stato).toBe('disponibile')
})
test('Sartori deve ancora compilare il questionario di oggi', () => {
  const oggi = s.sedute.find(x => x.id === 'seduta-2026-12-17')!
  expect(oggi.inizio).toBe('2026-12-17T10:00')
  expect(s.questionari.some(q => q.sedutaId === oggi.id && q.giocatoreId === 'sartori')).toBe(false)
})
test('riferimenti validi', () => { /* ogni *Id, destinatario, partecipante e convocato esiste in persone o sedute */ })
test('avanza di un minuto', () => expect(avanza({ ...s, ora: '2026-12-17T15:59' }).ora).toBe('2026-12-17T16:00'))
```

- [ ] **Step 3:** Esegui `npm test`. Atteso: FAIL, moduli mancanti.
- [ ] **Step 4:** Scrivi tipi e dati. Id delle persone: cognome minuscolo. Valori fissati: Sartori Luca 8 centrocampista; Morelli 3 a rischio "Decisione venerdì"; Grandi 11 a rischio "Lavoro ridotto fino a sabato"; Vitale 5 fermo, rientro `2027-01-10`; Fabbri 19 fermo, rientro `2026-12-28`. Allenamenti nelle ultime quattro settimane il martedì, mercoledì, giovedì, venerdì e sabato, con partite la domenica; venerdì 18 alle 10:00 "Tattica e palle inattive", sabato 19 alle 10:00 "Rifinitura", entrambe di 60 minuti. GPS e fatica generati con un generatore a seme fisso. Almeno otto comunicazioni, due messaggi per area, due schede, tre analisi. Nessun nome di calciatore noto.
- [ ] **Step 5:** `npm test` e `npm run build`. Atteso: PASS e build senza errori.
- [ ] **Step 6:** Commit `progetto, tipi e dati iniziali`.

---

### Task 2: Permessi e vista filtrata

**Files:** Create `src/dominio/permessi.ts`, `src/dominio/vista.ts` e i rispettivi test.

**Interfaces, Produces:**

```ts
class ErrorePermesso extends Error {}
gruppiPermessi(ruolo: RuoloId): Gruppo[]
personePermesse(s: StatoApp, daId: string): string[]
membri(s: StatoApp, g: Gruppo): string[]
giocatoriVisibili(s: StatoApp, perId: string): string[]   // di chi vede GPS, test, fatica e schede
interface Vista { io: Persona; ora: string; persone: Persona[]; comunicazioni: Comunicazione[]; messaggi: Messaggio[]; sedute: Seduta[]; questionari: Questionario[]; segnalazioni: Segnalazione[]; statiFisici: StatoFisico[]; visite: Visita[]; noteMediche: NotaMedica[]; convocazione?: Convocazione; gps: Gps[]; test: TestAtletico[]; schede: Scheda[]; analisi: Analisi[]; notifiche: Notifica[] }
vistaPer(s: StatoApp, perId: string): Vista
```

- [ ] **Step 1: Scrivi i test che falliscono**

```ts
test.each([
  ['ds', ['squadra','portieri','staff-tecnico','area-medica','dirigenza','tutti']],
  ['tm', ['squadra','portieri','staff-tecnico','area-medica','dirigenza','tutti']],
  ['allenatore', ['squadra','portieri','staff-tecnico']], ['vice', ['squadra','portieri','staff-tecnico']],
  ['preparatore', ['squadra','portieri','staff-tecnico']], ['analyst', ['squadra','portieri','staff-tecnico']],
  ['all-portieri', ['portieri','staff-tecnico']], ['fisio', ['squadra','staff-tecnico']],
  ['capitano', ['squadra']], ['giocatore', []],
])('gruppi per %s', (r, g) => expect(gruppiPermessi(r as RuoloId)).toEqual(g))

test('solo allenatore, tra staff, medico e giocatori, scrive al DS', () => {
  const chi = s.persone.filter(p => p.area !== 'dirigenza' && personePermesse(s, p.id).includes(id('ds'))).map(p => p.ruolo)
  expect(chi).toEqual(['allenatore'])
})
test('il giocatore scrive a TM, staff, fisio e capitano, non ai compagni', …)   // 1 + 5 + 1 + 1 = 8 persone
test('l\'allenatore dei portieri scrive solo ai 3 portieri tra i giocatori', …)

const MEDICI = ['ginocchio-segreto', 'motivo-segreto', 'terapia-segreta', 'diario-segreto']
// stato con questi testi in segnalazione, visita, terapia e diario di Sartori
test.each(tutteLePersone)('nessun dettaglio medico per chi non deve vederlo', p => {
  const testo = JSON.stringify(vistaPer(conDettagli, p.id))
  const visti = MEDICI.filter(m => testo.includes(m))
  expect(visti).toEqual(p.ruolo === 'fisio' ? MEDICI : p.id === 'sartori' ? MEDICI.slice(0, 3) : [])
})
test('lo staff vede quando è la visita ma non il motivo; la dirigenza non vede visite', …)
test('il giocatore vede solo la propria disponibilità, fatica, GPS e test', …)
test('l\'allenatore dei portieri vede GPS solo dei portieri e disponibilità di tutti', …)
test('convocazione nascosta finché non pubblicata, tranne allo staff tecnico; portiereConsigliato solo allo staff tecnico', …)
test('messaggi solo della propria area', …)
test('risposta visibile solo a mittente e titolare del filo', …)
```

- [ ] **Step 2:** `npm test`. Atteso: FAIL.
- [ ] **Step 3:** Implementa seguendo le tabelle 5.1 e 5.2 del documento. `vistaPer` costruisce ogni campo con una lista di ciò che è permesso, mai togliendo campi da una copia completa.
- [ ] **Step 4:** `npm test`. Atteso: PASS.
- [ ] **Step 5:** Commit `permessi e vista filtrata`.

---

### Task 3: Regole di comunicazioni, spazi e notifiche

**Files:** Create `src/dominio/comunicazioni.ts`, `src/dominio/notifiche.ts` e test.

**Interfaces, Produces:**

```ts
notifica(s: StatoApp, perIds: string[], testo: string, link: string): StatoApp
segnaNotificheLette(s: StatoApp, perId: string): StatoApp
inviaComunicazione(s, daId: string, d: { destinazione: Destinazione; oggetto: string; testo: string; importante: boolean }): StatoApp
apri(s, perId: string, comId: string): StatoApp            // legge le normali, non le importanti
confermaLettura(s, perId: string, comId: string): StatoApp
sollecita(s, daId: string, comId: string): StatoApp
rispondi(s, daId: string, comId: string, testo: string, filoDi?: string): StatoApp
mancanti(c: Comunicazione): string[]
inEvidenza(v: Vista): Comunicazione[]                       // importanti ricevute e non confermate
scriviMessaggio(s, daId: string, testo: string, rispostaA?: string): StatoApp
```

- [ ] **Step 1: Test che falliscono:** dal TM alla squadra 24 destinatari e nessuna copia; dall'allenatore alla squadra `copiaA` contiene solo il TM; a una persona sola `copiaA` è vuoto; invio non permesso lancia `ErrorePermesso`; oggetto o testo vuoti (anche solo spazi) lanciano `Error('Scrivi oggetto e testo')`; `apri` su importante non registra la lettura, su normale sì; `confermaLettura` ripetuta conserva il primo orario; chi è in copia non conta in `mancanti` e non può rispondere; `sollecita` notifica solo i mancanti e solo il mittente può farlo; il mittente risponde nel filo di un destinatario; una seconda comunicazione identica dello stesso mittente nello stesso minuto non viene creata.
- [ ] **Step 2:** `npm test`. Atteso: FAIL.
- [ ] **Step 3:** Implementa.
- [ ] **Step 4:** `npm test`. Atteso: PASS.
- [ ] **Step 5:** Commit `regole delle comunicazioni`.

---

### Task 4: Regole di allenamenti, area medica e convocazioni

**Files:** Create `src/dominio/allenamenti.ts`, `medica.ts`, `convocazioni.ts` e test.

**Interfaces, Consumes:** `notifica`, `inviaComunicazione`. **Produces:**

```ts
salvaSeduta(s, daId: string, x: Omit<Seduta,'id'> & { id?: string }): StatoApp
annullaSeduta(s, daId: string, sedutaId: string): StatoApp
partecipa(s, giocatoreId: string, x: Seduta): boolean
questionarioDaFare(s: StatoApp, giocatoreId: string): Seduta | undefined   // ultimo allenamento finito e senza risposta
compilaQuestionario(s, giocatoreId: string, d: { sedutaId: string; fatica: number; fastidio?: DatiFastidio }): StatoApp
segnalaFastidio(s, giocatoreId: string, d: DatiFastidio): StatoApp
fissaVisita(s, fisioId: string, d: { giocatoreId: string; quando: string; motivo: string }): StatoApp
aggiornaDisponibilita(s, fisioId: string, d: { giocatoreId: string; stato: Disponibilita; indicazione: string; rientro?: string }): StatoApp
aggiungiNota(s, fisioId: string, d: { giocatoreId: string; tipo: 'terapia'|'diario'; testo: string }): StatoApp
chiudiSegnalazione(s, fisioId: string, id: string): StatoApp
impostaConvocati(s, daId: string, ids: string[]): StatoApp
consigliaPortiere(s, daId: string, portiereId: string): StatoApp
pubblicaConvocazioni(s, daId: string): StatoApp
```

`Vista` deve bastare alle pagine, quindi aggiungi a `Vista` il campo `questionarioDaFare?: Seduta`.

- [ ] **Step 1: Test che falliscono**

```ts
test('una segnalazione porta da 20, 2, 2 a 19, 3, 2 e avvisa le persone giuste', () => {
  const d = segnalaFastidio(s, 'sartori', { zona: 'ginocchio', lato: 'destro', intensita: 'media', nota: 'nota-segreta' })
  expect(conta(d)).toEqual([19, 3, 2])
  expect(stato(d, 'sartori')).toMatchObject({ stato: 'a-rischio', inAttesa: true })
  const nuove = d.notifiche.filter(n => !s.notifiche.some(v => v.id === n.id))
  expect(ruoli(nuove)).toEqual(['allenatore', 'fisio', 'preparatore', 'vice'])
  expect(JSON.stringify(nuove)).not.toMatch(/ginocchio|nota-segreta/)
})
test('un giocatore fermo resta fermo con la stessa data di rientro, ma la segnalazione arriva', …)
test('secondo invio del questionario: stato invariato', …)
test.each([0, 11, 5.5])('fatica %s rifiutata', …)
test('aggiornaDisponibilita azzera inAttesa e porta la segnalazione in gestione; solo il fisio può farlo', …)
```

Inoltre: sedute create da allenatore, vice e preparatore per tutti; dall'allenatore dei portieri solo con `partecipanti: 'portieri'`; dal TM solo `tipo: 'impegno'`; altri ruoli `ErrorePermesso`; ogni modifica notifica i partecipanti; una visita notifica solo il giocatore; solo l'allenatore convoca e pubblica; la pubblicazione crea una comunicazione importante per 24 persone; solo `all-portieri` consiglia, e solo un portiere.

- [ ] **Step 2:** `npm test`. Atteso: FAIL.
- [ ] **Step 3:** Implementa.
- [ ] **Step 4:** `npm test`. Atteso: PASS.
- [ ] **Step 5:** Commit `regole di allenamenti, area medica e convocazioni`.

---

### Task 5: Archivio e stato dell'app

**Files:** Create `src/archivio/archivio.ts`, `src/stato/AppProvider.tsx` e test.

**Interfaces, Produces:**

```ts
interface Archivio { carica(): { stato: StatoApp; personaId?: string; avviso?: 'ripristinato' }; salva(stato: StatoApp, personaId?: string): boolean; svuota(): void }
archivioBrowser(memoria?: Storage): Archivio               // chiave 'club-demo'
useApp(): { vista?: Vista; esegui(f: (s: StatoApp) => StatoApp): { ok: true } | { ok: false; errore: string }; cambiaPersona(id?: string): void; azzera(): void; avviso?: string; profili: Persona[] }
```

`profili` contiene solo id, nome, ruolo, numero e reparto, e serve al cambio di ruolo. `esegui` applica la funzione, avanza l'orologio e salva. Se la funzione restituisce lo stesso stato l'orologio non avanza.

- [ ] **Step 1: Test che falliscono:** salva e ricarica dà lo stesso stato; JSON rotto o `versione` diversa restituisce lo stato iniziale con `avviso: 'ripristinato'`; una memoria che lancia eccezioni non blocca l'app e `salva` restituisce `false`; un `ErrorePermesso` in `esegui` restituisce `{ ok: false }` e lascia lo stato com'era; dopo `azzera` lo stato è quello iniziale.
- [ ] **Step 2:** `npm test`. Atteso: FAIL.
- [ ] **Step 3:** Implementa con `useReducer` e contesto React.
- [ ] **Step 4:** `npm test`. Atteso: PASS.
- [ ] **Step 5:** Commit `archivio nel browser e stato`.

---

### Task 6: Guscio, stile Maglia e cambio ruolo

**Files:** Create `src/stile/*.css`, `src/ui/*` tranne `Grafico.tsx`, `src/App.tsx`, `src/pagine/Oggi.tsx` (solo struttura), `playwright.config.ts`, `e2e/ruoli.spec.ts`. Test `src/ui/menu.test.ts`, `src/confini.test.ts`.

**Interfaces, Produces:**

```ts
interface VoceMenu { percorso: string; etichetta: string; icona: Icon; figli?: { percorso: string; etichetta: string }[]; inBasso?: boolean }
menuPer(ruolo: RuoloId): VoceMenu[]
percorsoPermesso(ruolo: RuoloId, percorso: string): boolean
<Riquadro titolo riassunto? icona? aperto?>                // details/summary
<StatoGiocatore stato inAttesa?>  <NumeroMaglia numero>  <Campana>
dataLunga(iso), oraBreve(iso), giorno(iso)                 // formato.ts
```

Menu: tutti hanno Oggi, Comunicazioni, Allenamenti e lo spazio della propria area. In più: **giocatore e capitano** I miei dati, Le mie schede, Area medica, Convocazioni, Analisi; **fisio** Area medica (Segnalazioni, Visite, Giocatori), Squadra (Disponibilità, Schede giocatori, Convocazioni), Dati; **staff tecnico** Squadra (Disponibilità, Schede giocatori, Convocazioni), Dati (Carico e fatica, GPS, Test), Schede individuali, Analisi; **dirigenza** Squadra (Disponibilità, Schede giocatori, Convocazioni), Andamento. Su telefono in basso: Oggi, Messaggi, Allenamenti, Menu.

- [ ] **Step 1: Test che falliscono:** ogni ruolo ha esattamente tre voci `inBasso`; `percorsoPermesso('allenatore', '/area-medica')` è `false` e per `fisio` è `true`; `confini.test.ts` legge i file in `src/pagine` e fallisce se trova import da `dati/` o la parola `StatoApp`; in Playwright, per ogni ruolo a 360, 768 e 1440 px, "Oggi" mostra l'avviso demo, nessun errore in console e `scrollWidth <= innerWidth`; un indirizzo non permesso porta a "Oggi" con il messaggio "Questa pagina non è disponibile per il tuo ruolo"; dal telefono il menu si apre, Esc lo chiude e il focus torna al pulsante.
- [ ] **Step 2:** `npm test; npm run e2e`. Atteso: FAIL.
- [ ] **Step 3:** Porta lo stile B della bozza in `base.css` con le variabili `--club`, `--ink`, `--mute`, `--line`, `--bg`, `--ok`, `--warn`, `--stop`. Il cambio ruolo sta in alto: "Stai guardando come: Allenatore". Il ruolo Giocatore ha un secondo selettore per il giocatore.
- [ ] **Step 4:** `npm test; npm run e2e`. Atteso: PASS. Guarda le schermate a 360 e 1440 px accanto alla bozza.
- [ ] **Step 5:** Commit `guscio, stile e cambio ruolo`.

---

### Task 7: Pagine di comunicazioni, spazi interni e notifiche

**Files:** Create `src/pagine/Comunicazioni.tsx`, `src/pagine/Spazio.tsx`. Modify `src/ui/Campana.tsx`. Test accanto.

**Interfaces, Consumes:** Task 2, 3, 5. Indirizzi: `/comunicazioni`, `/comunicazioni/nuova?a=<personaId>`, `/comunicazioni/:id`, `/spazio`.

- [ ] **Step 1: Test che falliscono:** il giocatore vede nell'elenco dei destinatari solo le sue 8 persone; una comunicazione importante ha "Ho letto" e sparisce dall'evidenza dopo il tocco; il mittente vede "Letta da N su M", apre chi manca e preme "Sollecita"; due clic rapidi su "Invia" creano una sola comunicazione; con campi vuoti compare l'errore accanto al campo e il testo scritto non si perde; un oggetto di 200 caratteri senza spazi va a capo a 360 px; il filtro "Da leggere" e la ricerca funzionano e hanno uno stato vuoto con testo utile.
- [ ] **Step 2:** `npm test`. Atteso: FAIL.
- [ ] **Step 3:** Implementa.
- [ ] **Step 4:** `npm test; npm run e2e`. Atteso: PASS.
- [ ] **Step 5:** Commit `pagine di comunicazioni e spazi`.

---

### Task 8: Pagine di allenamenti, questionario e area medica

**Files:** Create `src/pagine/Allenamenti.tsx`, `src/pagine/AreaMedica.tsx`, `src/ui/Questionario.tsx`, `src/ui/ModuloFastidio.tsx`. Test accanto.

**Interfaces, Produces:** `<Questionario seduta>`, `<ModuloFastidio onInvia>`, usati anche da `Oggi`. Zone del corpo: testa, collo, spalla, schiena, inguine, anca, coscia, ginocchio, polpaccio, caviglia, piede, altro. Indirizzi: `/allenamenti`, `/allenamenti/:id`, `/area-medica`, `/area-medica/:giocatoreId`.

- [ ] **Step 1: Test che falliscono:** dall'Area medica il giocatore può segnalare un fastidio anche senza questionario; con "No" il questionario si invia in due tocchi (fatica, No) più conferma; con "Sì" chiede zona, lato e intensità; dopo l'invio compare "Grazie, abbiamo avvisato il fisioterapista" solo se c'è un fastidio; il campo dell'indicazione ha il testo "La leggono staff e dirigenza: non scrivere dettagli medici"; scegliendo "fermo" la data di rientro è obbligatoria; solo chi può vede "Nuova seduta"; il TM vede "Nuovo impegno".
- [ ] **Step 2:** `npm test`. Atteso: FAIL.
- [ ] **Step 3:** Implementa. Pulsanti grandi per la fatica come nella bozza, con le etichette "leggero" e "massimo" agli estremi.
- [ ] **Step 4:** `npm test; npm run e2e`. Atteso: PASS.
- [ ] **Step 5:** Commit `pagine di allenamenti e area medica`.

---

### Task 9: Squadra, convocazioni e "Oggi" per ogni ruolo

**Files:** Create `src/pagine/Squadra.tsx`, `SchedaGiocatore.tsx`, `Convocazioni.tsx`. Modify `src/pagine/Oggi.tsx`. Test accanto.

- [ ] **Step 1: Test che falliscono:** "Oggi" dell'allenatore mostra 20, 2, 2 e dopo una segnalazione 19, 3, 2 con Sartori "A rischio, in attesa del fisioterapista"; per ogni ruolo "Oggi" mostra in primo piano gli elementi della tabella 6.3; filtri per reparto e stato; convocare un giocatore a rischio mostra l'avviso e non blocca; il portiere consigliato è visibile allo staff tecnico; dopo la pubblicazione il giocatore vede la lista.
- [ ] **Step 2:** `npm test`. Atteso: FAIL.
- [ ] **Step 3:** Implementa. Il riepilogo a tre blocchi della bozza è un componente `<RiepilogoRosa>` in `src/ui`.
- [ ] **Step 4:** `npm test; npm run e2e`. Atteso: PASS.
- [ ] **Step 5:** Commit `squadra, convocazioni e pagina Oggi`.

---

### Task 10: Pagina iniziale e percorsi guidati

**Files:** Create `src/pagine/Inizio.tsx`, `src/percorsi/percorsi.ts`, `src/percorsi/BarraPercorso.tsx`, `e2e/percorsi.spec.ts`. Modify `AppProvider.tsx`, `archivio.ts` (salva anche il percorso in corso). Test `src/percorsi/percorsi.test.ts`.

**Interfaces, Produces:**

```ts
interface Passo { id: string; personaId: string; percorso: string; titolo: string; testo: string; evidenzia: string; fatto(s: StatoApp): boolean; falloPerMe(s: StatoApp): StatoApp }
const PERCORSI: { fastidio: Passo[]; messaggio: Passo[] }
simulaLetture(s: StatoApp, comId: string, quanti: number): StatoApp
```

`evidenzia` è il valore di un attributo `data-guida` sull'elemento. Quando `fatto` diventa vero si abilita "Avanti". I passi di sola lettura hanno `fatto: () => true`.

- [ ] **Step 1: Test che falliscono:** applicando tutti i `falloPerMe` del percorso fastidio si ottengono 19, 3, 2 e una visita alle `2026-12-17T17:00`; nel percorso messaggio, dopo il passo del giocatore le letture sono 20 su 24 e dopo il sollecito 24 su 24; la comunicazione del percorso resta sopra ad almeno tre comunicazioni più recenti del giocatore. In Playwright, a 360 e 1440 px: entrambi i percorsi completati con "Fallo per me" e una volta con le azioni manuali; ricarica a metà e si riprende dallo stesso passo; "Esci" funziona a ogni passo; Indietro non blocca; con dati già modificati compare "Le modifiche fatte finora verranno azzerate".
- [ ] **Step 2:** `npm test; npm run e2e`. Atteso: FAIL.
- [ ] **Step 3:** Implementa. Testi di "Inizio": titolo "Le informazioni giuste, alle persone giuste, in tempo." e sottotitolo "Una sola piattaforma per comunicazioni, allenamenti e condizione dei giocatori, al posto di chat e fogli sparsi." Pulsanti "Il fastidio che nessuno sapeva" e "Il messaggio finito troppo in alto", poi la scelta del ruolo per area. Alla fine di ogni percorso un confronto di due righe, "Con la chat" e "Qui", e il passaggio all'uso libero.
- [ ] **Step 4:** `npm test; npm run e2e`. Atteso: PASS.
- [ ] **Step 5:** Commit `pagina iniziale e percorsi guidati`. **Da qui la demo si può mostrare.**

---

### Task 11: Schede individuali e catalogo esercizi

**Files:** Create `scripts/estrai-esercizi.mjs`, `src/dati/catalogo.json`, `src/dominio/schede.ts`, `src/pagine/Schede.tsx`, `src/pagine/Crediti.tsx`, `LICENZE.md`. Test accanto e `src/dati/catalogo.test.ts`.

**Interfaces, Produces:**

```ts
interface Esercizio { id: string; idOrigine: string; nome: string; zona: 'gambe'|'glutei'|'addome'|'schiena'|'parte alta'|'mobilità'|'salti'; attrezzatura: string[]; muscoli: string[]; passaggi: string[]; accorgimenti: string[]; immagine?: { file: string; attribuzione: string } }
const CATALOGO: Esercizio[]                                  // esportato da schede.ts: le pagine lo leggono da qui, non da src/dati
salvaScheda(s, daId: string, x: Omit<Scheda,'id'|'fatti'|'autoreId'> & { id?: string }): StatoApp
segnaEsercizio(s, giocatoreId: string, schedaId: string, esercizioId: string, fatto: boolean): StatoApp
avanzamento(x: Scheda, giocatoreId: string): { fatti: number; totale: number }
```

- [ ] **Step 1: Test che falliscono:** nel catalogo almeno 35 esercizi, id unici, e per ciascuno nome, attrezzatura, muscoli, almeno tre passaggi e uno o due accorgimenti; nessuna occorrenza di `trappole`, `gymvisual`, `.gif`; le schede iniziali usano solo esercizi del catalogo; solo il preparatore crea schede; una scheda senza esercizi o senza giocatori viene rifiutata con un messaggio; completare l'ultima voce notifica il preparatore una volta sola; il giocatore scorre gli esercizi e vede attrezzatura, muscoli, "Fai attenzione", passaggi e nota; la pagina è completa anche senza figura.
- [ ] **Step 2:** `npm test`. Atteso: FAIL.
- [ ] **Step 3:** Lo script riceve come argomenti il percorso di `exercises.json` (scaricato nella cartella temporanea, fuori dal progetto) e un elenco di id, ed estrae solo testo, attrezzatura e muscoli. Scegli gli esercizi: prevalenza di gambe, glutei, addome, adduttori, polpacci, salti, mobilità. Poi traduci i nomi, rileggi i passaggi e scrivi gli accorgimenti nel JSON.
- [ ] **Step 4:** Implementa regole e pagina come nella bozza delle schede. `Crediti.tsx` e `LICENZE.md` riportano la licenza MIT del dataset (Copyright (c) 2026 Hasan Emir Yıldırım) e quelle di Archivo e Phosphor.
- [ ] **Step 5:** `npm test; npm run e2e`. Atteso: PASS.
- [ ] **Step 6:** Commit `schede individuali e catalogo`.

---

### Task 12: Dati, analisi e andamento

**Files:** Create `src/dominio/misure.ts`, `src/ui/Grafico.tsx`, `src/pagine/Dati.tsx`, `Analisi.tsx`, `Andamento.tsx`. Modify `SchedaGiocatore.tsx`. Test accanto.

**Interfaces, Produces:**

```ts
faticaMedia(v: Vista, sedutaId: string): number | undefined
carico(v: Vista, giocatoreId: string): { data: string; valore: number }[]      // fatica × minuti
presenze(v: Vista, giocatoreId: string): { presenti: number; totale: number }  // dai dati GPS
perReparto(v: Vista): Record<Reparto, Record<Disponibilita, number>>
aggiungiTest(s, daId: string, d: Omit<TestAtletico,'id'>): StatoApp
salvaAnalisi(s, daId: string, d: Omit<Analisi,'id'|'autoreId'>): StatoApp
<Grafico tipo="barre"|"linea" titolo unita punti={{ etichetta, valore }[]}>    // SVG, con tabella alternativa
```

Unità: salto cm, sprint30 secondi (più basso è migliore), resistenza metri.

- [ ] **Step 1: Test che falliscono:** fatica 7 per 90 minuti dà carico 630; `faticaMedia` senza risposte è `undefined` e la pagina scrive "Nessuna risposta"; somma di `perReparto` uguale a 24; solo il preparatore aggiunge test, e un valore non positivo è rifiutato; uno sprint più veloce è indicato come miglioramento; solo analyst e allenatore dei portieri salvano analisi, e il secondo solo per `portieri` o `staff-tecnico`; ogni grafico ha titolo, unità e tabella alternativa; la pagina Analisi dice "I video non sono inclusi in questa demo".
- [ ] **Step 2:** `npm test`. Atteso: FAIL.
- [ ] **Step 3:** Implementa.
- [ ] **Step 4:** `npm test; npm run e2e`. Atteso: PASS.
- [ ] **Step 5:** Commit `dati, analisi e andamento`.

---

### Task 13: Personalizzazione per un club

**Files:** Create `src/club/club.ts`, `src/club/Personalizza.tsx`. Modify `App.tsx`. Test accanto.

**Interfaces, Produces:**

```ts
interface Club { nome: string; colore: string }                 // colore '#RRGGBB'
CLUB_BASE: Club                                                // { nome: 'US Montelago', colore: '#1D3FA6' }
leggiClub(ricerca: string): Club
linkClub(base: string, c: Club): string
coloreLeggibile(hex: string): string                           // scurisce finché il bianco ha contrasto ≥ 4,5
iniziali(nome: string): string
```

- [ ] **Step 1: Test che falliscono:** `leggiClub('?club=Real%20Borgo&colore=7A1432')`; `colore=zzz` dà il colore base; `club=%3Cimg%20src%3Dx%3E` compare come testo; un nome di 200 caratteri diventa di 40; un nome vuoto dà quello base; `coloreLeggibile('#FFE600')` ha contrasto almeno 4,5 col bianco, anche sulle righe chiare del menu (bianco al 7%); `leggiClub` di un link creato con `linkClub` restituisce lo stesso club; "Copia link" mostra il link da copiare a mano se gli appunti non sono disponibili; "Riporta tutto all'inizio" chiede conferma.
- [ ] **Step 2:** `npm test`. Atteso: FAIL.
- [ ] **Step 3:** Implementa. Anche il titolo della pagina usa il nome del club, seguito da "demo".
- [ ] **Step 4:** `npm test; npm run e2e`. Atteso: PASS.
- [ ] **Step 5:** Commit `personalizzazione per un club`.

---

### Task 14: Figure degli esercizi (facoltativo)

**Files:** Create `src/figure/pose.ts`, `src/figure/Figura.tsx`. Modify `Schede.tsx`. Test `src/figure/pose.test.ts`.

**Interfaces, Produces:** `POSE: Record<string, { a: Posa; b: Posa; attrezzo?: 'bilanciere'|'manubri'|'elastico'|'panca' }>`, `<Figura esercizioId ferma?>`, che restituisce `null` se la posa manca.

- [ ] **Step 1: Test che falliscono:** ogni chiave di `POSE` esiste nel catalogo; in entrambe le posizioni ogni arto è raggiungibile con le lunghezze fissate (gamba 46+46, braccio 28+28, busto 56 con tolleranza 1); con movimento ridotto la figura parte ferma; il pulsante alterna "Ferma il movimento" e "Mostra il movimento".
- [ ] **Step 2:** `npm test`. Atteso: FAIL.
- [ ] **Step 3:** Porta il disegno dalla bozza delle schede (funzioni `joint` e `draw`). Parti da squat, affondo e ponte, poi aggiungi gli esercizi di profilo. Guarda ogni figura nelle due posizioni e **togli quelle poco chiare**: un esercizio senza figura va bene.
- [ ] **Step 4:** `npm test`. Atteso: PASS.
- [ ] **Step 5:** Commit `figure degli esercizi`.

---

### Task 15: Verifica finale

**Files:** Modify `e2e/ruoli.spec.ts`. Create `README.md`.

- [ ] **Step 1:** Estendi `ruoli.spec.ts`: per ogni ruolo visita ogni voce di menu a 360, 768 e 1440 px, senza errori in console, senza scorrimento orizzontale e senza richieste verso altri domini.
- [ ] **Step 2:** `npm test; npm run build; npm run e2e` contro `vite preview`. Atteso: tutto PASS.
- [ ] **Step 3:** Guarda di persona ogni pagina a 360 e 1440 px con i colori `#1D3FA6`, `#7A1432`, `#0B5D3B` e `#FFE600`. Completa un percorso con la sola tastiera. Correggi ciò che trovi.
- [ ] **Step 4:** Ripassa il documento di progetto sezione per sezione e annota nel README ciò che manca, se manca.
- [ ] **Step 5:** README in italiano: cos'è, come si avvia, come si personalizza per un club, limiti della demo (permessi dimostrativi), cosa serve per la versione reale. Nessuna pubblicazione online.
- [ ] **Step 6:** Commit `verifica finale e README`.
