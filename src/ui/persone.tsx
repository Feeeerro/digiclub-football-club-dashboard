import type { Comunicazione, Persona } from '../dominio/tipi'
import type { Vista } from '../dominio/vista'
import { NOME_GRUPPO, NOME_RUOLO } from './formato'

export const trovaPersona = (v: Vista, id: string): Persona => v.persone.find(p => p.id === id)!
export const nomeIntero = (v: Vista, id: string) => { const p = trovaPersona(v, id); return `${p.nome} ${p.cognome}` }
export const cognome = (v: Vista, id: string) => trovaPersona(v, id).cognome
export const nomeERuolo = (v: Vista, id: string) => `${nomeIntero(v, id)}, ${NOME_RUOLO[trovaPersona(v, id).ruolo]}`
export const aChi = (v: Vista, c: Comunicazione) => c.destinazione.tipo === 'gruppo' ? NOME_GRUPPO[c.destinazione.gruppo] : nomeIntero(v, c.destinazione.id)
