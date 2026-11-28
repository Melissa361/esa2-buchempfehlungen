import { useState, type FormEvent } from 'react';
import { Bookmark, Check, Search, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import Buchkarte from '../komponenten/Buchkarte';
import type { useBuchsuche } from '../hooks/useBuchsuche';
import type { Leseregal } from '../hooks/useLeseregal';

interface EntdeckenProps {
  suchbegriff: string;
  suche: ReturnType<typeof useBuchsuche>;
  leseregal: Leseregal;
  suchen: (begriff: string) => void;
}

const leseideen = [
  { titel: 'Throne of Glass', autor: 'Sarah J. Maas', klasse: 'throne' },
  { titel: 'Fourth Wing', autor: 'Rebecca Yarros', klasse: 'wing' },
  { titel: 'Off-Campus', autor: 'Elle Kennedy', klasse: 'campus', suche: 'Elle Kennedy The Deal' },
];

export default function Entdecken({ suchbegriff, suche, leseregal, suchen }: EntdeckenProps) {
  const [eingabe, setEingabe] = useState(suchbegriff);
  const gueltigeEingabe = eingabe.trim().length >= 2;
  const { zustand } = suche;

  function absenden(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (gueltigeEingabe) suchen(eingabe.trim());
  }

  return (
    <>
      <section className="hero" aria-labelledby="entdecken-titel">
        <div className="rahmen hero-inhalt">
          <div>
            <h1 id="entdecken-titel">Was liest du<br /> als Nächstes?</h1>
            <p>Entdecke Bücher, sammle deine Favoriten und finde eine Geschichte, die zu deiner Stimmung passt.</p>
            <form onSubmit={absenden} className="suche">
              <label htmlFor="buchsuche">Bücher suchen</label>
              <div className="suchzeile">
                <Search size={21} aria-hidden="true" />
                <input id="buchsuche" type="search" value={eingabe} onChange={e => setEingabe(e.target.value)}
                  placeholder="Titel oder Autor:in" minLength={2} maxLength={120} required />
                <button className="primaer" type="submit" disabled={!gueltigeEingabe}>Suchen</button>
              </div>
            </form>
          </div>
          <div className="buchkunst" aria-hidden="true">
            <span className="halo" />
            <span className="kunst-buch eins" /><span className="kunst-buch zwei" />
            <span className="kunst-buch drei" /><span className="kunst-buch vier" />
            <Sparkles className="kunst-sterne" size={48} strokeWidth={1} />
          </div>
        </div>
      </section>
      <section className="rahmen seite ergebnisse" id="suchergebnisse" aria-labelledby="ergebnisse-titel">
        {zustand.art === 'bereit' ? (
          <>
            <h2 id="ergebnisse-titel">Leseideen zum Einstieg</h2>
            <p className="leise">Drei Favoriten aus dem ursprünglichen Bücherregal.</p>
            <ul className="ideen">
              {leseideen.map(idee => (
                <li key={idee.titel}>
                  <button className={`idee ${idee.klasse}`} type="button" onClick={() => {
                    const begriff = idee.suche ?? idee.titel;
                    setEingabe(begriff);
                    suchen(begriff);
                  }}>
                    <Search size={18} aria-hidden="true" />
                    <span><strong>{idee.titel}</strong><span>{idee.autor}</span></span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <div className="abschnitt-kopf">
              <h2 id="ergebnisse-titel">Bücher zu „{suchbegriff}“</h2>
              {zustand.art === 'erfolg' && zustand.buecher.length > 0 && (
                <Link className="sekundaer" to="/leseberatung"><Sparkles size={18} aria-hidden="true" /> Leseberatung</Link>
              )}
            </div>
            {zustand.art === 'laden' && <p className="hinweis" role="status">Bücher werden gesucht …</p>}
            {zustand.art === 'fehler' && <div className="hinweis fehler" role="alert">
              <p>{zustand.text}</p>
              <button type="button" className="sekundaer" onClick={suche.erneutSuchen}>Erneut versuchen</button>
            </div>}
            {zustand.art === 'erfolg' && (
              <>
                <p className="leise" role="status">{zustand.buecher.length === 0
                  ? 'Keine Treffer. Probier einen anderen Titel oder Autorennamen.'
                  : `${zustand.buecher.length} Treffer · Open Library`}</p>
                <ul className="buchliste">
                  {zustand.buecher.map(buch => {
                    const gemerkt = leseregal.regal.some(eintrag => eintrag.buch.id === buch.id);
                    return <li key={buch.id}><Buchkarte buch={buch} aktionen={
                      <button type="button" className="sekundaer" disabled={gemerkt}
                        aria-label={gemerkt ? `${buch.titel} ist im Regal` : `${buch.titel} merken`}
                        onClick={() => leseregal.merken(buch)}>
                        {gemerkt ? <Check size={16} aria-hidden="true" /> : <Bookmark size={16} aria-hidden="true" />}
                        {gemerkt ? 'Im Regal' : 'Merken'}
                      </button>
                    } /></li>;
                  })}
                </ul>
              </>
            )}
          </>
        )}
      </section>
    </>
  );
}
