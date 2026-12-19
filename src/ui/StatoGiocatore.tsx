import { CheckCircle, MinusCircle, Warning } from './icone'
import { NOME_STATO } from '../dominio/medica'
import type { Disponibilita, StatoFisico } from '../dominio/tipi'
import { dataBreve } from './formato'

const ICONA = { disponibile: CheckCircle, 'a-rischio': Warning, fermo: MinusCircle }

/** Solo ciò che staff e dirigenza possono leggere: mai il motivo medico. */
export const dettaglioStato = (x: StatoFisico) => x.inAttesa ? 'In attesa del fisioterapista' : [x.indicazione, x.rientro && `Rientro previsto ${dataBreve(x.rientro)}`].filter(Boolean).join('. ')

export function StatoGiocatore({ stato }: { stato: Disponibilita }) {
  const Icona = ICONA[stato]
  return <span className={`stato ${stato}`}><Icona size={20} weight="bold" aria-hidden />{NOME_STATO[stato]}</span>
}
export const NumeroMaglia = ({ numero }: { numero?: number }) => <span className="maglia"><span className="solo-lettore">Numero </span>{numero}</span>

export function RiepilogoRosa({ stati }: { stati: StatoFisico[] }) {
  const n = (d: Disponibilita) => stati.filter(x => x.stato === d).length
  return (
    <div className="riepilogo" data-guida="riepilogo">
      <p><b>{n('disponibile')}</b>disponibili</p><p><b>{n('a-rischio')}</b>a rischio</p><p><b>{n('fermo')}</b>{n('fermo') === 1 ? 'fermo' : 'fermi'}</p>
    </div>
  )
}
