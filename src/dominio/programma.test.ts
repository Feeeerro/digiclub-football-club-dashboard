import { statoIniziale } from '../dati/iniziale'
import { annullaSeduta, salvaSeduta } from './allenamenti'
import { ErrorePermesso } from './permessi'
import { ATTIVITA, ATTIVITA_PORTIERI, convocabili, dividiSquadre, orari, salvaProgramma, type NuovoBlocco } from './programma'
import type { StatoApp } from './tipi'
import { vistaPer } from './vista'

const s = statoIniziale(), DOMANI = 'seduta-2026-12-18'
const seduta = (x: StatoApp, id = DOMANI) => x.sedute.find(y => y.id === id)!
const blocco = (attivita: string, durataMin = 15, altro: Partial<NuovoBlocco> = {}): NuovoBlocco => ({ attivita, durataMin, nota: '', squadre: [], ...altro })
const nuove = (dopo: StatoApp, prima = s) => dopo.notifiche.filter(n => !prima.notifiche.some(v => v.id === n.id)).map(n => n.perId).sort()

test('le esercitazioni sono le diciotto richieste', () => {
  expect(Object.values(ATTIVITA)).toEqual(['Riscaldamento', 'Riscaldamento tecnico', 'Esercitazione tattica', 'Cross e conclusioni', 'Esercitazione attacco', 'Esercitazione difesa', 'Esercitazione centrocampo', 'Possessi', 'Costruzioni', 'Lavoro atletico', 'Lavoro forza', 'Test', 'Palle inattive', 'Partitella', 'Partita tutto campo', 'Partite a tema', 'Torneino', 'Defaticamento'])
})
test.each(['mazzocchetti', 'clemente', 'giovannone'])('%s imposta il programma nell’ordine scelto', chi => {
  const d = salvaProgramma(s, chi, DOMANI, 'squadra', [blocco('riscaldamento', 10), blocco('possessi', 20, { nota: ' 5 contro 2 ' }), blocco('riscaldamento', 5)])
  expect(seduta(d).programma).toMatchObject([{ attivita: 'riscaldamento', durataMin: 10, autoreId: chi }, { attivita: 'possessi', nota: '5 contro 2' }, { attivita: 'riscaldamento' }])
  expect(new Set(seduta(d).programma.map(b => b.id)).size).toBe(3)
})
test.each(['de-luca', 'di-quinzio', 'montini', 'longo', 'de-nicola', 'arrigoni'])('%s non tocca il programma della squadra', chi => {
  expect(() => salvaProgramma(s, chi, DOMANI, 'squadra', [blocco('test')])).toThrow(ErrorePermesso)
})
test('il preparatore inserisce il suo lavoro in mezzo a un programma già pronto, e si sa che è suo', () => {
  const base = salvaProgramma(s, 'mazzocchetti', DOMANI, 'squadra', [blocco('riscaldamento'), blocco('partitella')]), [a, b] = seduta(base).programma
  const d = salvaProgramma(base, 'giovannone', DOMANI, 'squadra', [a, blocco('lavoro-atletico', 20), b])
  expect(seduta(d).programma.map(x => [x.attivita, x.autoreId])).toEqual([['riscaldamento', 'mazzocchetti'], ['lavoro-atletico', 'giovannone'], ['partitella', 'mazzocchetti']])
  expect(seduta(d).programma[0].id).toBe(a.id)
})
test('il programma dei portieri lo scrive solo il loro allenatore', () => {
  const d = salvaProgramma(s, 'di-quinzio', DOMANI, 'portieri', [blocco('uscite-alte', 20)])
  expect(seduta(d).programmaPortieri).toMatchObject([{ attivita: 'uscite-alte', autoreId: 'di-quinzio' }])
  expect(seduta(d).programma).toEqual(seduta(s).programma)
  for (const chi of ['mazzocchetti', 'clemente', 'giovannone', 'de-luca', 'mercorelli']) expect(() => salvaProgramma(s, chi, DOMANI, 'portieri', [blocco('uscite-alte')])).toThrow(ErrorePermesso)
  expect(() => salvaProgramma(s, 'di-quinzio', DOMANI, 'portieri', [blocco('torneino')])).toThrow('Esercitazione non trovata')
  expect(Object.keys(ATTIVITA_PORTIERI)).toContain('uscite-alte')
})
test('il programma dei portieri non arriva mai ai giocatori di movimento', () => {
  const d = salvaProgramma(s, 'di-quinzio', DOMANI, 'portieri', [blocco('uscite-alte', 20, { nota: 'nota-portieri' })])
  for (const p of s.persone) {
    const vede = JSON.stringify(vistaPer(d, p.id)).includes('nota-portieri')
    expect([p.id, vede]).toEqual([p.id, p.area !== 'spogliatoio' || p.reparto === 'portieri'])
  }
})
test('chi è coinvolto viene avvisato: la squadra per il programma comune, i soli portieri per il loro', () => {
  const squadra = nuove(salvaProgramma(s, 'giovannone', DOMANI, 'squadra', [blocco('test')]))
  expect(squadra).toHaveLength(26)
  expect(squadra).toEqual(expect.arrayContaining(['mazzocchetti', 'clemente', 'arrigoni']))
  expect(nuove(salvaProgramma(s, 'di-quinzio', DOMANI, 'portieri', [blocco('uscite-alte')]))).toEqual(['clemente', 'conicella', 'mazzocchetti', 'mercorelli'])
})
test.each([[0], [NaN], [12.5], [300]])('durata %s rifiutata', durataMin => {
  expect(() => salvaProgramma(s, 'mazzocchetti', DOMANI, 'squadra', [blocco('test', durataMin)])).toThrow('Controlla la durata')
})
test('esercitazioni sconosciute, partite, sedute finite o annullate sono rifiutate', () => {
  expect(() => salvaProgramma(s, 'mazzocchetti', DOMANI, 'squadra', [blocco('inventata')])).toThrow('Esercitazione non trovata')
  expect(() => salvaProgramma(s, 'mazzocchetti', 'seduta-2026-12-20', 'squadra', [blocco('test')])).toThrow('Solo gli allenamenti')
  expect(() => salvaProgramma(s, 'mazzocchetti', 'seduta-2026-12-17', 'squadra', [blocco('test')])).toThrow('già finito')
  expect(() => salvaProgramma(annullaSeduta(s, 'mazzocchetti', DOMANI), 'mazzocchetti', DOMANI, 'squadra', [blocco('test')])).toThrow('annullato')
})
test('salvare senza modifiche non avvisa nessuno', () => {
  expect(salvaProgramma(s, 'mazzocchetti', DOMANI, 'squadra', seduta(s).programma)).toBe(s)
})
test('chi sposta la seduta non può cambiarne il programma', () => {
  const x = seduta(s), d = salvaSeduta(s, 'de-luca', { ...x, titolo: 'Spostato', programma: [], programmaPortieri: [] } as never)
  expect(seduta(d)).toMatchObject({ titolo: 'Spostato', programma: x.programma, programmaPortieri: x.programmaPortieri })
})
test('gli orari seguono l’ordine e le durate', () => {
  expect(orari('2026-12-18T10:00', [{ durataMin: 10 }, { durataMin: 25 }, { durataMin: 5 }])).toEqual(['10:00', '10:10', '10:35'])
})
test('i programmi iniziali sono validi e durano quanto la seduta', () => {
  const allenamenti = s.sedute.filter(x => x.tipo === 'allenamento')
  for (const x of allenamenti) {
    expect(x.programma.every(b => b.attivita in ATTIVITA) && x.programmaPortieri.every(b => b.attivita in ATTIVITA_PORTIERI)).toBe(true)
    if (x.partecipanti === 'squadra') expect([x.id, x.programma.reduce((t, b) => t + b.durataMin, 0)]).toEqual([x.id, x.durataMin])
  }
  expect(seduta(s).programmaPortieri.length).toBeGreaterThan(0)
})

describe('squadre', () => {
  const x = seduta(s), tutti = convocabili(s, x), liberi = tutti.filter(p => s.statiFisici.find(f => f.giocatoreId === p.id)!.stato === 'disponibile')
  const con = (squadre: string[][]) => [blocco('partitella', 15, { squadre })]
  test('si può scegliere tra chi partecipa e non è fermo', () => {
    expect(tutti).toHaveLength(22)
    expect(tutti.map(p => p.id)).not.toContain('formiconi')
    expect(convocabili(s, seduta(s, 'portieri-2026-12-18')).map(p => p.id)).toEqual(['mercorelli', 'conicella'])
  })
  test.each([2, 3, 4])('la divisione in %i è equilibrata per numero e per reparto', n => {
    const squadre = dividiSquadre(liberi, n)
    expect(squadre.flat().sort()).toEqual(liberi.map(p => p.id).sort())
    const scarto = (k: number[]) => Math.max(...k) - Math.min(...k)
    expect(scarto(squadre.map(q => q.length))).toBeLessThanOrEqual(1)
    for (const r of ['portieri', 'difensori', 'centrocampisti', 'attaccanti']) expect(scarto(squadre.map(q => q.filter(id => liberi.find(p => p.id === id)!.reparto === r).length))).toBeLessThanOrEqual(1)
  })
  test('allenatore e allenatore in seconda le salvano; il preparatore non le cambia', () => {
    for (const chi of ['mazzocchetti', 'clemente']) expect(seduta(salvaProgramma(s, chi, DOMANI, 'squadra', con([['ferrari'], ['perpetuini']]))).programma[0].squadre).toEqual([['ferrari'], ['perpetuini']])
    const d = salvaProgramma(s, 'mazzocchetti', DOMANI, 'squadra', con([['ferrari'], ['perpetuini']])), b = seduta(d).programma[0]
    const e = salvaProgramma(d, 'giovannone', DOMANI, 'squadra', [{ ...b, nota: 'Ritmo alto', squadre: [] }, blocco('test', 10, { squadre: [['ferrari'], ['perpetuini']] })])
    expect(seduta(e).programma.map(y => y.squadre)).toEqual([[['ferrari'], ['perpetuini']], []])
  })
  test.each([
    [[['ferrari']], 'Servono da due a quattro squadre'], [[['ferrari'], []], 'Ogni squadra ha bisogno di almeno un giocatore'],
    [[['ferrari', 'perpetuini'], ['ferrari']], 'Un giocatore può stare in una sola squadra'], [[['ferrari'], ['formiconi']], 'Formiconi non è disponibile per questo allenamento'],
    [[['ferrari'], ['longo']], 'Longo non è disponibile per questo allenamento'],
  ])('%j rifiutate', (squadre, errore) => {
    expect(() => salvaProgramma(s, 'mazzocchetti', DOMANI, 'squadra', con(squadre))).toThrow(errore)
  })
  test('se un giocatore si ferma dopo, il resto del programma si può ancora correggere', () => {
    const d = salvaProgramma(s, 'mazzocchetti', DOMANI, 'squadra', con([['ferrari'], ['perpetuini']]))
    const fermo = { ...d, statiFisici: d.statiFisici.map(f => f.giocatoreId === 'ferrari' ? { ...f, stato: 'fermo' as const } : f) }
    expect(seduta(salvaProgramma(fermo, 'mazzocchetti', DOMANI, 'squadra', [{ ...seduta(d).programma[0], nota: 'Nuova' }])).programma[0].nota).toBe('Nuova')
  })
})
