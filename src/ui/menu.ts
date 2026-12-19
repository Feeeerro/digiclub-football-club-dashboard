import { Barbell, CalendarDots, ChartBar, ChatText, ClipboardText, FirstAidKit, House, ListChecks, LockSimple, Strategy, TrendUp, UsersThree, type Icon } from './icone'
import type { AreaId, RuoloId } from '../dominio/tipi'

export interface VoceMenu { percorso: string; etichetta: string; icona: Icon; figli?: { percorso: string; etichetta: string }[]; inBasso?: boolean }

export const AREA: Record<RuoloId, AreaId> = {
  ds: 'dirigenza', tm: 'dirigenza', allenatore: 'tecnica', vice: 'tecnica', 'all-portieri': 'tecnica', preparatore: 'tecnica', analyst: 'tecnica',
  fisio: 'medica', capitano: 'spogliatoio', giocatore: 'spogliatoio',
}
export const NOME_SPAZIO: Record<AreaId, string> = { dirigenza: 'Spazio dirigenza', tecnica: 'Spazio staff', medica: 'Spazio medico', spogliatoio: 'Spogliatoio' }

const squadra: VoceMenu = {
  percorso: '/squadra', etichetta: 'Squadra', icona: UsersThree,
  figli: [{ percorso: '/squadra', etichetta: 'Disponibilità' }, { percorso: '/squadra/rosa', etichetta: 'Schede giocatori' }, { percorso: '/convocazioni', etichetta: 'Convocazioni' }],
}
const dati: VoceMenu = {
  percorso: '/dati', etichetta: 'Dati', icona: ChartBar,
  figli: [{ percorso: '/dati', etichetta: 'Carico e fatica' }, { percorso: '/dati/gps', etichetta: 'GPS' }, { percorso: '/dati/test', etichetta: 'Test atletici' }],
}

function proprie(area: AreaId): VoceMenu[] {
  switch (area) {
    case 'spogliatoio': return [
      { percorso: '/area-medica', etichetta: 'Area medica', icona: FirstAidKit }, { percorso: '/schede', etichetta: 'Le mie schede', icona: Barbell },
      { percorso: '/dati', etichetta: 'I miei dati', icona: ChartBar }, { percorso: '/convocazioni', etichetta: 'Convocazioni', icona: ListChecks },
      { percorso: '/analisi', etichetta: 'Analisi', icona: Strategy }]
    case 'medica': return [
      { percorso: '/area-medica', etichetta: 'Area medica', icona: FirstAidKit, figli: [{ percorso: '/area-medica', etichetta: 'Segnalazioni' }, { percorso: '/area-medica/visite', etichetta: 'Visite' }, { percorso: '/area-medica/giocatori', etichetta: 'Giocatori' }] },
      squadra, dati]
    case 'tecnica': return [squadra, dati, { percorso: '/schede', etichetta: 'Schede individuali', icona: Barbell }, { percorso: '/analisi', etichetta: 'Analisi', icona: Strategy }]
    case 'dirigenza': return [squadra, { percorso: '/andamento', etichetta: 'Andamento', icona: TrendUp }]
  }
}

export function menuPer(ruolo: RuoloId): VoceMenu[] {
  const area = AREA[ruolo]
  return [
    { percorso: '/oggi', etichetta: 'Oggi', icona: House, inBasso: true },
    { percorso: '/comunicazioni', etichetta: 'Comunicazioni', icona: ChatText, inBasso: true },
    { percorso: '/allenamenti', etichetta: 'Allenamenti', icona: CalendarDots, inBasso: true },
    ...proprie(area),
    { percorso: '/spazio', etichetta: NOME_SPAZIO[area], icona: area === 'spogliatoio' ? ClipboardText : LockSimple },
  ]
}

const radice = (p: string) => '/' + (p.split('/')[1] ?? '')

/** Una pagina di dettaglio segue la sua sezione: se /squadra è nel menu, lo è anche /squadra/neri. */
export function percorsoPermesso(ruolo: RuoloId, percorso: string): boolean {
  if (!AREA[ruolo]) return false
  const aperte = menuPer(ruolo).flatMap(v => [v.percorso, ...(v.figli ?? []).map(f => f.percorso)]).map(radice)
  return [...aperte, '/crediti'].includes(radice(percorso))
}
