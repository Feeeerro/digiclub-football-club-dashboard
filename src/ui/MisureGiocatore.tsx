import { carico, confrontoTest, presenze, PROVE, storicoTest, ultimeSedute, type Prova } from '../dominio/misure'
import { useVista } from '../stato/AppProvider'
import { dataBreve, numero } from './formato'
import { Grafico } from './Grafico'

/** Presenze, fatica, carico e ultimo GPS di un giocatore, nei limiti di ciò che il ruolo vede. */
export function MisureGiocatore({ giocatoreId }: { giocatoreId: string }) {
  const v = useVista(), p = presenze(v, giocatoreId), gps = v.gps.filter(g => g.giocatoreId === giocatoreId)
  const fatica = v.questionari.filter(q => q.giocatoreId === giocatoreId), ultimi = gps.slice(-10), ultimo = gps.at(-1)
  const media = fatica.length ? fatica.reduce((t, q) => t + q.fatica, 0) / fatica.length : undefined
  const giorni = new Map(ultimeSedute(v).map(x => [x.id, x.inizio]))
  return (
    <>
      <section className="carta">
        <h2>Ultime quattro settimane</h2>
        <div className="blocchi">
          <p><b>{p.presenti} su {p.totale}</b>allenamenti</p>
          {media !== undefined && <p><b>{numero(media, 1)}</b>fatica media su 10</p>}
          {ultimo && <p><b>{numero(ultimo.distanzaKm, 1)} km</b>ultima seduta, {dataBreve(giorni.get(ultimo.sedutaId) ?? ultimo.data)}</p>}
          {ultimo && <p><b>{numero(Math.max(...gps.map(g => g.velocitaMax)), 1)}</b>km/h, velocità massima</p>}
        </div>
      </section>
      <div className="colonne pari">
        <section className="carta"><Grafico titolo="Carico" unita="fatica per minuti" punti={carico(v, giocatoreId).slice(-10).map(x => ({ etichetta: dataBreve(x.data), valore: x.valore }))} /></section>
        <section className="carta"><Grafico titolo="Distanza" unita="km" decimali={1} tipo="linea" punti={ultimi.map(g => ({ etichetta: dataBreve(g.data), valore: g.distanzaKm }))} /></section>
      </div>
    </>
  )
}

type Confronto = ReturnType<typeof confrontoTest>
export function EsitoTest({ c, prova }: { c: Confronto; prova: Prova }) {
  if (!c?.esito) return <span className="muto">Primo test</span>
  if (c.esito === 'uguale') return <span>Uguale</span>
  return <span className={c.esito === 'meglio' ? 'stato disponibile' : 'stato a-rischio'}>{c.esito === 'meglio' ? 'Meglio' : 'Peggio'} {c.differenza! > 0 ? '+' : '−'}{numero(Math.abs(c.differenza!), PROVE[prova].decimali)}</span>
}

export function TestGiocatore({ giocatoreId }: { giocatoreId: string }) {
  const v = useVista()
  return (
    <div className="griglia larga">{(Object.keys(PROVE) as Prova[]).map(p => (
      <section key={p} className="carta">
        <Grafico tipo="linea" titolo={PROVE[p].nome} unita={PROVE[p].menoEMeglio ? `${PROVE[p].unita}, meno è meglio` : PROVE[p].unita} decimali={PROVE[p].decimali} punti={storicoTest(v, giocatoreId, p).slice(-5).map(t => ({ etichetta: dataBreve(t.data), valore: t.valore }))} />
        <p><EsitoTest c={confrontoTest(v, giocatoreId, p)} prova={p} /></p>
      </section>
    ))}</div>
  )
}
