import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useClub } from '../club/ClubProvider'
import { Personalizza } from '../club/Personalizza'
import { PERCORSI, type PercorsoId } from '../percorsi/percorsi'
import { usePercorso } from '../percorsi/usePercorso'
import { useApp } from '../stato/AppProvider'
import { Finestra } from '../ui/Finestra'
import { NOME_RUOLO } from '../ui/formato'
import { personaDelRuolo, RUOLI_PER_AREA, Stemma } from '../ui/Guscio'
import { ArrowRight } from '../ui/icone'

const CHAT = ['Chi porta i palloni?', 'Io no', 'Ahahah', 'Ragazzi la borraccia', 'A che ora la palestra?']

export function Inizio() {
  const { profili, cambiaPersona, modificato } = useApp(), vai = useNavigate(), guida = usePercorso(), club = useClub()
  // I ruoli sono in fondo alla pagina: quella che si apre deve partire dall'inizio.
  useEffect(() => () => window.scrollTo(0, 0), [])
  const [chiesto, setChiesto] = useState<PercorsoId>()
  const avvia = (id: PercorsoId) => modificato ? setChiesto(id) : guida.avvia(id)
  return (
    <div className="inizio">
      <header className="apertura su-club">
        <div className="largo">
          <div className="pila">
            <p className="club"><Stemma /><span>{club.nome}</span></p>
            <h1>Le informazioni giuste, alle persone giuste, in tempo.</h1>
            <p className="sotto-titolo">Una sola piattaforma per comunicazioni, allenamenti e condizione dei giocatori, al posto di chat e fogli sparsi.</p>
          </div>
          <div className="scena" aria-hidden>
            <div className="chat"><p className="perso">Domenica ritrovo alle 13:30!</p>{CHAT.map(t => <p key={t}>{t}</p>)}</div>
            <div className="carta evidenza"><p className="etichetta">Importante</p><b>Ritrovo anticipato alle 13:30</b><div className="avanza"><i style={{ width: '83.3%' }} /></div><p>Letta da 20 su 24</p></div>
          </div>
        </div>
      </header>
      <main className="largo pila">
        <section className="pila" aria-labelledby="percorsi">
          <div><h2 id="percorsi">Guarda come funziona</h2><p className="muto">Due situazioni che ogni squadra conosce. Circa due minuti ciascuna.</p></div>
          <div className="storie">{(Object.keys(PERCORSI) as PercorsoId[]).map(id => (
            <button key={id} className="storia" aria-label={PERCORSI[id].nome} onClick={() => avvia(id)}><strong>{PERCORSI[id].nome}</strong><span>{PERCORSI[id].problema}</span><span className="via">Inizia <ArrowRight size={20} /></span></button>
          ))}</div>
          {guida.passo && <div className="azioni"><button className="bottone secondo" onClick={guida.torna}>Riprendi “{guida.percorso!.nome}”</button></div>}
        </section>
        <section className="pila" aria-labelledby="ruoli">
          <div><h2 id="ruoli">Oppure entra con un ruolo</h2><p className="muto">Non serve registrarsi. Puoi cambiare ruolo quando vuoi.</p></div>
          <div className="aree">{RUOLI_PER_AREA.map(([area, ruoli]) => (
            <div key={area}><h3>{area}</h3><ul>{ruoli.map(r => (
              <li key={r}><button onClick={() => { guida.esci(); cambiaPersona(personaDelRuolo(profili, r)); vai('/oggi') }}>{NOME_RUOLO[r]}<ArrowRight size={18} aria-hidden /></button></li>
            ))}</ul></div>
          ))}</div>
        </section>
        <section className="carta"><h2>Vuoi vederla con i colori di un altro club?</h2><p>Cambia nome e colore in pochi secondi e invia il link.</p><div className="azioni"><Personalizza classe="bottone secondo" /></div></section>
        <p className="muto">I nomi dei giocatori e di quasi tutto lo staff sono reali. Infortuni, visite, note mediche, misure e messaggi sono inventati e non descrivono quelle persone. Quello che scrivi resta solo su questo dispositivo.</p>
      </main>
      <Finestra aperta={!!chiesto} onChiudi={() => setChiesto(undefined)} titolo="Ricominciare dai dati iniziali?">
        <div className="modulo"><h2>Ricominciare dai dati iniziali?</h2><p>Le modifiche fatte finora verranno azzerate.</p>
          <div className="azioni"><button className="bottone" onClick={() => guida.avvia(chiesto!)}>Inizia il percorso</button><button className="bottone secondo" onClick={() => setChiesto(undefined)}>Annulla</button></div></div>
      </Finestra>
    </div>
  )
}
