import { useState } from 'react'
import { Campo } from '../ui/Campi'
import { Finestra } from '../ui/Finestra'
import { Copy, PaintBucket } from '../ui/icone'
import { COLORI, linkClub } from './club'
import { useCambiaClub, useClub } from './ClubProvider'

export function Personalizza({ classe }: { classe?: string }) {
  const [aperta, setAperta] = useState(false)
  return (
    <>
      <button className={classe} onClick={() => setAperta(true)}><PaintBucket size={22} aria-hidden />Personalizza la demo</button>
      <Finestra aperta={aperta} onChiudi={() => setAperta(false)} titolo="Personalizza la demo"><Pannello onChiudi={() => setAperta(false)} /></Finestra>
    </>
  )
}

function Pannello({ onChiudi }: { onChiudi: () => void }) {
  const club = useClub(), cambia = useCambiaClub(), [nome, setNome] = useState(club.nome), [esito, setEsito] = useState<'copiato' | 'a-mano'>()
  const link = linkClub(window.location.href, club)
  const copia = async () => {
    try { await navigator.clipboard.writeText(link); setEsito('copiato') } catch { setEsito('a-mano') }
  }
  return (
    <div className="modulo">
      <h2>Personalizza la demo</h2>
      <p>Scegli nome e colore, poi invia il link: chi lo apre vede la demo con l’aspetto del suo club.</p>
      <Campo etichetta="Nome del club"><input value={nome} maxLength={40} onChange={e => { setNome(e.target.value); setEsito(undefined); cambia({ ...club, nome: e.target.value }) }} /></Campo>
      <fieldset className="campo"><legend>Colore</legend><div className="azioni">
        {COLORI.map(([n, c]) => <button key={c} type="button" className="tinta" style={{ background: c }} aria-label={n} aria-pressed={club.colore === c} onClick={() => { setEsito(undefined); cambia({ ...club, colore: c }) }} />)}
        <label className="tinta altra">Altro<input type="color" value={club.colore.toLowerCase()} aria-label="Altro colore" onChange={e => { setEsito(undefined); cambia({ ...club, colore: e.target.value }) }} /></label>
      </div><span className="aiuto">Se un colore è troppo chiaro viene scurito, così i testi restano leggibili.</span></fieldset>
      <Campo etichetta="Link da inviare"><input readOnly value={link} onFocus={e => e.target.select()} /></Campo>
      <p role="status">{esito === 'copiato' ? 'Link copiato' : esito === 'a-mano' ? 'Non riesco a copiarlo da solo. Copialo da qui sopra.' : ''}</p>
      <p className="muto">Lo stemma resta generico: usare quello vero richiede il permesso del club.</p>
      <div className="azioni"><button className="bottone" onClick={copia}><Copy size={20} aria-hidden />Copia il link</button><button className="bottone secondo" onClick={onChiudi}>Chiudi</button></div>
    </div>
  )
}
