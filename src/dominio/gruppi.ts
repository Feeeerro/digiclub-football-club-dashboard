import type { Gruppo, Persona } from './tipi'

export function membri(persone: Persona[], gruppo: Gruppo): string[] {
  const nel = (p: Persona) => {
    switch (gruppo) {
      case 'tutti': return true
      case 'squadra': return p.area === 'spogliatoio'
      case 'portieri': return p.reparto === 'portieri'
      case 'staff-tecnico': return p.area === 'tecnica'
      case 'area-medica': return p.area === 'medica'
      case 'dirigenza': return p.area === 'dirigenza'
    }
  }
  return persone.filter(nel).map(p => p.id)
}
