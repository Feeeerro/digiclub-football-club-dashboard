# Dashboard per club di calcio: progetto della demo

Data: 19 dicembre 2026
Stato: approvato il 19 dicembre 2026
Bozza visiva di riferimento: `2026-12-19-bozza-stile-maglia.html` (stile B, "Maglia") e `2026-12-19-bozza-schede.html` (schede individuali)

Le scelte segnate con **[proposta]** non vengono dagli appunti né dalla conversazione: sono state aggiunte per completare il progetto e si possono cambiare.

## 1. Intento

In un club le informazioni passano da chat comuni, dove si perdono, e i dati stanno su piattaforme diverse. La piattaforma riunisce comunicazioni e dati in un solo posto, e ogni ruolo vede e fa solo ciò che gli compete.

Questa prima versione è una **demo con dati inventati**. Serve a due cose:

- convincere un club che un prodotto così risolve i suoi problemi di comunicazione e organizzazione, al punto da volerlo sviluppare per sé;
- stare in un portfolio.

I due problemi da far riconoscere a chi guarda:

1. Un allenatore o un fisioterapista non sa che un giocatore ha avuto un fastidio in settimana.
2. Una comunicazione importante si perde nella chat, sommersa dai messaggi successivi.

## 2. Obiettivi, non obiettivi, cose da evitare

**Obiettivi**

- Chi apre il link da solo, anche da telefono, capisce a cosa serve e completa un percorso guidato in circa due minuti.
- I due problemi sono risolti con flussi che funzionano davvero, non con schermate finte.
- Ogni ruolo degli appunti ha la sua area, con permessi diversi.
- La demo si può presentare con nome e colore di un club specifico.

**Non obiettivi di questa versione**

- Account, password, server, dati condivisi tra dispositivi.
- Notifiche sul telefono, email, SMS.
- Dati reali di persone, import da GPS o altre piattaforme.
- Chat libera.
- Riproduzione di video.
- Immagini di terzi senza licenza, comprese quelle del dataset di esercizi.
- App negli store, lingue diverse dall'italiano.

**Da evitare: la demo fallisce se**

- somiglia a un'altra chat;
- un dettaglio medico compare a chi non deve vederlo;
- una persona poco pratica di tecnologia si blocca;
- un visitatore trova schermate vuote o modifiche lasciate da altri;
- qualcuno la scambia per il prodotto ufficiale di un club vero.

## 3. Vincoli

- **Prima il telefono:** circa l'80% degli accessi previsti è da telefono. Da 360 px in su, senza scorrimento orizzontale.
- **PC curato:** dirigenza e staff tecnico analizzano i dati da PC.
- **Layout in stile WordPress:** menu a sinistra con sottomenu, contenuti compressi che si espandono.
- **Interfaccia:** progettata con la skill `ui-ux-pro-max`, secondo la bozza approvata.

## 4. Approcci valutati

| Approccio | Vantaggi | Svantaggi |
|---|---|---|
| **1. Tutta nel browser (scelto)** | Sempre pulita per chi la apre, nessun account, nessun server, pubblicazione gratuita | Due dispositivi non si scambiano dati |
| 2. Server e database | Effetto dal vivo con due telefoni, base per la versione reale | Più lavoro e manutenzione, visitatori che modificano gli stessi dati |
| WordPress o strumenti senza codice (scartato) | Avvio rapido | Permessi e stile difficili da ottenere, poco valore come portfolio |

Scelto il primo perché il link deve funzionare sempre, anche senza una presentazione dal vivo. Il passaggio da un ruolo all'altro si mostra cambiando ruolo sullo stesso dispositivo.

## 5. Ruoli e aree

| Area | Ruoli | Responsabile **[proposta]** |
|---|---|---|
| Dirigenza | Direttore sportivo, Team manager | Direttore sportivo |
| Area tecnica | Allenatore, Allenatore in seconda, Allenatore dei portieri, Preparatore atletico, Match analyst | Allenatore |
| Area medica | Fisioterapista | Fisioterapista |
| Spogliatoio | Capitano, Giocatori | Capitano |

Il club inventato è la **US Montelago**: 24 giocatori (3 portieri, 8 difensori, 8 centrocampisti, 5 attaccanti), capitano compreso, e 8 persone di dirigenza e staff. Tutti i nomi sono inventati.

Si entra scegliendo un ruolo, senza password. Il ruolo Giocatore parte da Luca Sartori, numero 8, e permette di passare a un altro giocatore della rosa **[proposta]**.

### 5.1 Cosa vede ciascuno

| Informazione | Giocatore | Capitano | Fisioterapista | Staff tecnico | Dirigenza |
|---|---|---|---|---|---|
| Dettagli di un fastidio, terapie, diario clinico | solo i propri* | solo i propri* | tutti | no | no |
| Disponibilità, rientro previsto, indicazione per lo staff | la propria | la propria | tutti | tutti | tutti |
| Data e ora di una visita | le proprie | le proprie | tutte | sì, senza motivo | no |
| Fatica dopo l'allenamento | la propria | la propria | tutti | tutti | tutti, come andamento |
| Dati GPS e test atletici | i propri | i propri | sola lettura | tutti | sintesi per giocatore |
| Allenamenti | i propri | i propri | tutti | tutti | tutti |
| Convocazioni | dopo la pubblicazione | dopo la pubblicazione | dopo la pubblicazione | sempre | dopo la pubblicazione |
| Spazio interno di un'area | Spogliatoio | Spogliatoio | Area medica | Area tecnica | Dirigenza |

\* Il diario clinico è riservato al fisioterapista anche per il giocatore interessato **[proposta]**.

L'Allenatore dei portieri vede dati, schede e fatica dei soli portieri **[proposta]**, oltre alla disponibilità di tutta la rosa.

### 5.2 Chi scrive a chi

L'invio è **diretto**. Il Team manager riceve in copia ogni comunicazione rivolta alla squadra o a un gruppo di giocatori, e non deve approvarla.

| Chi scrive | Destinatari possibili |
|---|---|
| Direttore sportivo | Chiunque: singoli, aree, squadra, tutto il club |
| Team manager | Chiunque: singoli, aree, squadra, tutto il club |
| Allenatore | Squadra, singoli giocatori, staff tecnico, fisioterapista, Team manager, Direttore sportivo |
| Allenatore in seconda, Preparatore atletico, Match analyst | Squadra, singoli giocatori, staff tecnico, fisioterapista, Team manager |
| Allenatore dei portieri | Portieri, staff tecnico, fisioterapista, Team manager |
| Fisioterapista | Squadra, singoli giocatori, staff tecnico, Team manager |
| Capitano | Squadra, più i destinatari di un giocatore |
| Giocatore | Team manager, singoli membri dello staff tecnico, fisioterapista, capitano |

- Dello staff tecnico solo l'Allenatore scrive al Direttore sportivo, come dagli appunti.
- Un giocatore che vuole parlare con il Direttore sportivo passa dal Team manager, che gli appunti indicano come suo intermediario **[proposta]**.
- Le comunicazioni a una persona sola restano private tra mittente e destinatario, senza copia al Team manager. Lo stesso vale per gli spazi interni.

## 6. Funzioni

### 6.1 Pagina iniziale

- Una frase sul problema, una sulla soluzione, poi due azioni: avviare un percorso guidato o scegliere un ruolo.
- L'avviso "Demo con dati inventati" resta visibile in tutta l'applicazione.

### 6.2 Percorsi guidati

Una barra mostra passo, spiegazione e pulsante per proseguire, ed evidenzia l'elemento da usare. Il visitatore può fare l'azione da sé o premere "Fallo per me" **[proposta]**. Il ruolo cambia da solo tra un passo e l'altro. Ogni percorso parte dai dati iniziali: se il visitatore ha già fatto modifiche, viene avvisato prima che si azzerino. Si può uscire in ogni momento.

**Percorso 1: il fastidio che nessuno sapeva**

1. *Giocatore (Sartori):* dopo l'allenamento segna fatica 7 e un fastidio al ginocchio destro.
2. *Fisioterapista:* trova la segnalazione, fissa la visita alle 17:00 e conferma "a rischio" con l'indicazione per lo staff.
3. *Allenatore:* vede Sartori a rischio, con l'orario della visita ma senza il motivo. Nelle convocazioni compare l'avviso.
4. *Direttore sportivo:* vede la condizione aggiornata della rosa, da 20 a 19 disponibili.

**Percorso 2: il messaggio finito troppo in alto**

1. *Team manager:* invia alla squadra la comunicazione importante "Ritrovo anticipato alle 13:30".
2. *Giocatore:* la trova in evidenza sopra i messaggi più recenti e preme "Ho letto".
3. *Team manager:* vede "Letta da 20 su 24", apre l'elenco di chi manca e sollecita.
4. *Team manager:* le letture arrivano a 24 su 24.

Le letture degli altri giocatori sono simulate solo in questo percorso. Nell'uso libero una comunicazione appena inviata parte da zero letture e aumenta quando si cambia ruolo e la si legge.

### 6.3 Pagina "Oggi"

È la prima pagina di ogni ruolo. In alto le cose da fare, sotto i riquadri compressi.

| Ruolo | In primo piano |
|---|---|
| Giocatore, Capitano | Comunicazioni importanti da leggere, questionario dopo l'allenamento, prossimo allenamento |
| Fisioterapista | Segnalazioni da gestire, visite di oggi, giocatori a rischio o fermi |
| Allenatore, Allenatore in seconda | Disponibilità della rosa, comunicazioni, fatica media |
| Preparatore atletico | Fatica e carico della settimana, schede assegnate e completate |
| Allenatore dei portieri | Disponibilità e prossime sedute dei portieri |
| Match analyst | Prossima partita, analisi condivise |
| Team manager | Comunicazioni in attesa di lettura, programma della settimana, disponibilità |
| Direttore sportivo | Condizione della rosa per reparto, giocatori fermi con data di rientro, andamento |

### 6.4 Comunicazioni

- Elenco ricevute e inviate, con ricerca semplice e filtro "Da leggere".
- Nuova comunicazione: destinatari, oggetto, testo, segno "Importante". I destinatari proposti sono solo quelli permessi dal ruolo.
- Una comunicazione normale risulta letta quando si apre. Una importante resta in cima finché il destinatario non preme "Ho letto".
- Il mittente vede quanti hanno letto e chi manca, e può sollecitare: chi manca riceve una nuova notifica.
- Le risposte restano sotto la comunicazione. Nelle comunicazioni a più persone una risposta è visibile solo a chi l'ha scritta e al mittente, così non nasce una chat di gruppo **[proposta]**.

### 6.5 Spazi interni

Bacheca privata per ciascuna area, con messaggi e risposte visibili a tutti i suoi membri. Nell'area medica, che ha un solo componente, è il suo spazio per appunti di lavoro **[proposta]**.

### 6.6 Allenamenti e questionario

- Vista settimanale. Ogni seduta ha titolo, data, ora, luogo, durata, programma e partecipanti.
- Allenatore, Allenatore in seconda e Preparatore atletico creano, modificano e annullano sedute per tutti. L'Allenatore dei portieri solo per i portieri.
- Il Team manager aggiunge allo stesso calendario gli impegni organizzativi, come ritrovi e trasferte **[proposta]**.
- Creazioni, modifiche e annullamenti generano una notifica per i partecipanti.
- A fine seduta ogni partecipante trova il questionario: fatica da 1 a 10 e "Hai sentito qualche fastidio?". Se risponde sì indica zona del corpo, lato, intensità (lieve, media, forte) e una nota facoltativa.
- Il giocatore può segnalare un fastidio anche in un altro momento, dall'Area medica.

### 6.7 Area medica e disponibilità

- Gli stati sono tre: **disponibile**, **a rischio**, **fermo**.
- Una nuova segnalazione porta il giocatore ad "a rischio, in attesa del fisioterapista", salvo che sia già fermo. Resta aperta finché il fisioterapista non la gestisce **[proposta: passaggio automatico]**.
- Il fisioterapista può fissare una visita, aggiornare stato e rientro previsto, scrivere una terapia per il giocatore, aggiungere note al diario e chiudere la segnalazione.
- L'indicazione per lo staff è un campo separato, con il promemoria "La leggono staff e dirigenza: non scrivere dettagli medici".
- Il giocatore vede segnalazioni, visite e terapie proprie.

### 6.8 Squadra e convocazioni

- Elenco della rosa con filtri per reparto e stato.
- Scheda giocatore con ruolo in campo, disponibilità, presenze agli allenamenti, fatica, dati GPS e test, nei limiti della tabella 5.1.
- L'Allenatore dei portieri indica il portiere consigliato per la partita, visibile allo staff tecnico accanto alle convocazioni.
- L'Allenatore prepara le convocazioni. Se sceglie un giocatore a rischio o fermo compare un avviso, che non blocca la scelta. La pubblicazione invia una comunicazione importante alla squadra.

### 6.9 Dati, schede, analisi

Sezioni complete nell'aspetto ma più semplici nelle funzioni.

- **Carico e fatica:** fatica media per seduta, carico (fatica per minuti) e confronto tra giocatori.
- **GPS:** distanza, distanza ad alta velocità, scatti, velocità massima delle ultime quattro settimane. Sola lettura.
- **Test atletici:** salto, sprint sui 30 metri e resistenza, in quattro date della stagione. Il Preparatore atletico può aggiungere un risultato.
- **Analisi partite [proposta, gli appunti non descrivono il Match analyst]:** schede sulla prossima avversaria e sulla squadra, con titolo, minuto, testo e disegno del campo. Match analyst e Allenatore dei portieri le condividono con tutti o con un gruppo. I video non sono inclusi e la pagina lo dice.

### 6.10 Schede individuali

Gli esercizi vengono dal dataset [hasaneyldrm/exercises-dataset](https://github.com/hasaneyldrm/exercises-dataset) (1.324 esercizi, con istruzioni anche in italiano).

**Preparatore atletico**

- Sceglie gli esercizi dal catalogo, con ricerca per nome e filtri per zona del corpo e attrezzatura.
- Per ciascuno indica serie, ripetizioni o durata, recupero e una nota facoltativa.
- Dà un nome alla scheda, ne sceglie il tipo (palestra, attivazione pre allenamento, attivazione pre gara) e la assegna a uno o più giocatori.
- Vede chi l'ha completata.

**Giocatore**

- Apre la scheda e scorre gli esercizi uno alla volta. Ogni esercizio mostra figura animata, serie e ripetizioni, attrezzatura, muscoli coinvolti, "Fai attenzione", passaggi ed eventuale nota del preparatore.
- Può fermare il movimento. Segna ogni esercizio come fatto, e a fine scheda il preparatore riceve una notifica.

**Catalogo [proposta]**

- Una selezione di circa 40 esercizi utili a un calciatore, non tutti i 1.324. Nel dataset i nomi sono solo in inglese e i testi italiani contengono errori di traduzione (per esempio "trappole" per i trapezi), quindi ogni esercizio scelto va tradotto e riletto.
- Il dataset non ha un campo per gli accorgimenti. Si ricavano dai passaggi oppure si scrivono, uno o due per esercizio. Sono testi dimostrativi: prima di un uso reale li deve controllare un preparatore.
- Il catalogo è un file separato, così si possono aggiungere altri esercizi senza toccare le schermate.

**Figure (facoltative)**

- Sono un di più, non un requisito. La scheda deve essere completa e gradevole anche per un esercizio senza figura. Si disegnano per ultime e, se complicano il lavoro, si lasciano solo quelle riuscite.
- Le immagini e le animazioni del dataset sono di Gym visual. La licenza del repository le esclude in modo esplicito e chiede una licenza propria a chi le riusa, quindi **non vengono copiate né collegate**.
- Al loro posto ci sono figure originali disegnate dal codice: posizione iniziale, posizione finale e movimento tra le due, con la maglia del colore del club.
- Ogni esercizio può avere, in alternativa alla figura, un'immagine con la sua attribuzione. Se un giorno si ottiene una licenza da Gym visual basta aggiungere i file.
- I dati del dataset sono sotto licenza MIT: la nota di copyright resta nel progetto e in una pagina "Crediti".

### 6.11 Notifiche

Campanella con contatore ed elenco, dentro l'applicazione. Ogni notifica porta al contenuto. Nessun testo di notifica contiene dettagli medici.

### 6.12 Personalizzazione per un club

- Un pannello "Personalizza la demo" cambia nome e colore del club e genera un link da inviare, per esempio `?club=Nome&colore=7A1432`. Aprendolo, la demo appare già personalizzata.
- Lo stemma è uno scudo generico con le iniziali. Non si caricano loghi veri **[proposta]**.
- Se il colore scelto rende illeggibile il testo bianco, viene scurito in automatico.
- "Riporta tutto all'inizio" ripristina i dati, dopo una conferma.

## 7. Aspetto e uso

- Stile **Maglia**: il colore del club riempie il menu a righe e gli elementi principali, i blocchi sono pieni, i numeri grandi e su piccole maglie. Carattere Archivo.
- **PC:** menu a sinistra con sottomenu. **Telefono:** barra in basso con tre voci più "Menu", che apre il menu completo da sinistra.
- Il colore non è mai l'unico segnale: ogni stato ha anche icona e testo.
- Testo di base 16 px su telefono, pulsanti di almeno 44 px, contrasto almeno 4,5:1, uso completo da tastiera, rispetto della riduzione dei movimenti.
- Parole semplici, niente termini tecnici o inglesi quando esiste l'italiano.
- Grafici con valori leggibili e un'alternativa testuale.

## 8. Come è fatta

- **React, TypeScript e Vite**, con risultato finale in soli file statici, pubblicabili ovunque.
- Quattro parti separate:
  - **Dati:** tipi e dati iniziali inventati.
  - **Regole:** chi vede cosa, chi scrive a chi, passaggi di stato. Funzioni pure, senza interfaccia.
  - **Archivio:** lettura e scrittura nel browser, dietro un'interfaccia sostituibile in futuro da un server.
  - **Schermate:** ricevono dati già filtrati dalle regole e non decidono i permessi.
- **Orologio della demo [proposta]:** la data è ferma a giovedì 17 dicembre 2026, ore 15:40, con partita domenica 20 alle 14:30. Ogni azione avanza di un minuto. Così i dati restano coerenti in qualsiasi giorno si apra il link.
- **Salvataggio:** nel browser, con numero di versione. Se i dati salvati sono illeggibili o di una versione vecchia si riparte da quelli iniziali, con un avviso. Se il browser non permette di salvare, la demo funziona fino alla chiusura della pagina.
- **Privacy:** caratteri inclusi nel progetto, nessun servizio esterno, nessun cookie o tracciamento.

I permessi nel browser servono a **mostrare** come funzionerà il prodotto e non sono una protezione: una persona esperta può leggere tutti i dati della demo. È accettabile perché sono inventati. Nella versione reale i controlli devono stare sul server.

## 9. Verifica

- Test automatici sulle regole: ogni riga delle tabelle 5.1 e 5.2, gli stati di disponibilità, le conferme di lettura.
- Un test specifico controlla che i dettagli medici non arrivino mai a staff tecnico, dirigenza o altri giocatori, notifiche comprese.
- Un controllo automatico del catalogo: ogni esercizio ha nome italiano, attrezzatura, passaggi e almeno un accorgimento. Ogni figura presente va poi guardata a occhio nelle due posizioni.
- I due percorsi guidati provati dall'inizio alla fine su telefono e su PC.
- Controllo visivo di ogni ruolo a 360, 768 e 1440 px, e prova da sola tastiera.
- Controllo dei tre colori della bozza, più un colore molto chiaro.

## 10. Ordine di costruzione

1. Base: dati, regole, archivio, struttura delle pagine, scelta del ruolo, stile.
2. Comunicazioni, conferme di lettura, notifiche, spazi interni.
3. Allenamenti, questionario, area medica, disponibilità, convocazioni.
4. Pagina iniziale e percorsi guidati.
5. Schede individuali con catalogo, poi dati, analisi e vista del Direttore sportivo.
6. Personalizzazione, figure degli esercizi, verifica finale, file pronti per la pubblicazione.

Dopo il punto 4 la demo si può già mostrare. La pubblicazione online non è inclusa: si farà solo su richiesta.

## 11. Lasciato a chi costruisce

Nomi e numeri inventati nel rispetto di questo documento, testi delle comunicazioni, scelta dei circa 40 esercizi, librerie minori, disegno delle schermate non presenti nella bozza, struttura interna dei file.

## 12. Dopo la demo

Se un club è interessato servono account veri, controlli sul server, protezione e consensi per i dati sanitari secondo il GDPR (con attenzione ai minorenni), notifiche sul telefono e collegamento ai sistemi GPS. Dati, regole e schermate sono separati proprio per poterli aggiungere senza rifare l'interfaccia.
