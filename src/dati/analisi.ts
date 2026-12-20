import type { Analisi, Scheda } from '../dominio/tipi'
import { membri } from '../dominio/gruppi'
import { PERSONE } from './persone'

export const ANALISI: Analisi[] = [
  { id: 'an-1', autoreId: 'montini', titolo: 'Roccaverde: calci d’angolo contro', tema: 'avversaria', condivisaCon: 'squadra',
    momenti: [
      { minuto: '12', testo: 'Marcano a zona con cinque uomini: lo spazio libero è sul secondo palo.' },
      { minuto: '37', testo: 'Nessuno esce sul corto. Con due uomini vicino alla bandierina si crossa da più vicino.' },
      { minuto: '71', testo: 'Dopo la respinta salgono lenti: chi resta al limite può calciare.' },
    ],
    campo: [{ x: 88, y: 30, nostra: false }, { x: 88, y: 37, nostra: false }, { x: 88, y: 44, nostra: false }, { x: 94, y: 34, nostra: false }, { x: 94, y: 40, nostra: false }, { x: 83, y: 50, nostra: true }, { x: 86, y: 54, nostra: true }, { x: 78, y: 34, nostra: true }, { x: 98, y: 3, nostra: true }] },
  { id: 'an-2', autoreId: 'montini', titolo: 'La nostra uscita dal basso', tema: 'squadra', condivisaCon: 'staff-tecnico',
    momenti: [
      { minuto: '8', testo: 'Il mediano resta coperto: mancano due linee di passaggio.' },
      { minuto: '54', testo: 'Quando il terzino sale la squadra guadagna trenta metri in tre passaggi.' },
    ],
    campo: [{ x: 5, y: 34, nostra: true }, { x: 18, y: 22, nostra: true }, { x: 18, y: 46, nostra: true }, { x: 32, y: 8, nostra: true }, { x: 32, y: 60, nostra: true }, { x: 37, y: 34, nostra: true }, { x: 29, y: 27, nostra: false }, { x: 29, y: 41, nostra: false }, { x: 44, y: 34, nostra: false }] },
  { id: 'an-3', autoreId: 'di-quinzio', titolo: 'Roccaverde: come calciano i rigori', tema: 'avversaria', condivisaCon: 'portieri',
    momenti: [
      { minuto: '29', testo: 'Il numero 10 guarda a destra e calcia a sinistra, tre volte su quattro.' },
      { minuto: '88', testo: 'Il numero 9 tira centrale quando la partita è in equilibrio.' },
    ],
    campo: [{ x: 99, y: 34, nostra: true }, { x: 89, y: 34, nostra: false }] },
]

const voce = (esercizioId: string, serie: number, quantita: number, unita: 'ripetizioni' | 'secondi', recuperoSec: number, nota = '') => ({ esercizioId, serie, quantita, unita, recuperoSec, nota })

export const SCHEDE: Scheda[] = [
  { id: 'sc-1', nome: 'Forza gambe', tipo: 'palestra', autoreId: 'giovannone', assegnataA: ['arrigoni', 'mercuri', 'tataranni', 'iaccarino'],
    voci: [voce('squat-bilanciere', 4, 6, 'ripetizioni', 120, 'Parti leggero. Se senti fastidio, fermati e segnalalo.'), voce('affondi-camminata', 3, 10, 'ripetizioni', 90), voce('ponte-glutei', 3, 12, 'ripetizioni', 60), voce('polpacci-piedi', 3, 15, 'ripetizioni', 45)],
    fatti: { mercuri: ['squat-bilanciere', 'affondi-camminata', 'ponte-glutei', 'polpacci-piedi'], tataranni: ['squat-bilanciere'] } },
  { id: 'sc-2', nome: 'Attivazione prima della partita', tipo: 'pre-gara', autoreId: 'giovannone', assegnataA: membri(PERSONE, 'squadra').filter(id => !['formiconi', 'petrella'].includes(id)),
    voci: [voce('ponte-glutei', 2, 10, 'ripetizioni', 30), voce('plancia-torsione', 2, 8, 'ripetizioni', 30), voce('affondi-camminata', 2, 8, 'ripetizioni', 30, 'Passo ampio, senza fretta.')],
    fatti: {} },
]
