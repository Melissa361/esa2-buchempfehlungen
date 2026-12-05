import { useState } from 'react';
import { LibraryBig, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import Buchkarte from '../komponenten/Buchkarte';
import type { Leseregal } from '../hooks/useLeseregal';
import { lesestatus, type Lesestatus } from '../typen/buch';

interface RegalProps {
  leseregal: Leseregal;
}

export default function Regal({ leseregal }: RegalProps) {
  const [filter, setFilter] = useState<Lesestatus | 'Alle'>('Alle');
  const eintraege = leseregal.regal.filter(eintrag => filter === 'Alle' || eintrag.status === filter);

  return (
    <section className="rahmen seite innenseite" aria-labelledby="regal-titel">
      <h1 id="regal-titel">Mein Regal</h1>
      <p className="intro">Deine gemerkten Bücher und dein Lesefortschritt. Das Regal wird in diesem Browser gespeichert.</p>
      {!leseregal.speichernMoeglich && <p role="alert" className="hinweis fehler">
        Der Browserspeicher ist gerade gesperrt. Änderungen sind nur bis zum Neuladen sichtbar.
      </p>}
      {leseregal.regal.length > 0 ? (
        <>
          <div className="regal-filter">
            <label htmlFor="regal-filter">Lesestatus</label>
            <select id="regal-filter" value={filter} onChange={e => {
              setFilter(lesestatus.find(status => status === e.target.value) ?? 'Alle');
            }}>
              <option>Alle</option>
              {lesestatus.map(status => <option key={status} value={status}>{status} ({leseregal.regal.filter(eintrag => eintrag.status === status).length})</option>)}
            </select>
          </div>
          <p role="status" className="leise">{eintraege.length === 0 ? 'Keine Bücher mit diesem Status.' : `${eintraege.length} im Regal angezeigt`}</p>
          <ul className="buchliste">
            {eintraege.map(({ buch, status }) => (
              <li key={buch.id}>
                <Buchkarte buch={buch} aktionen={
                  <>
                    <select aria-label={`Lesestatus für ${buch.titel}`} value={status} onChange={e => {
                      const wert = lesestatus.find(option => option === e.target.value);
                      if (wert) leseregal.statusSetzen(buch.id, wert);
                    }}>
                      {lesestatus.map(option => <option key={option}>{option}</option>)}
                    </select>
                    <button type="button" className="sekundaer nur-icon" aria-label={`${buch.titel} entfernen`}
                      onClick={() => leseregal.entfernen(buch.id)}><Trash2 size={18} aria-hidden="true" /></button>
                  </>
                } />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <div className="leer" role="status">
          <LibraryBig size={34} aria-hidden="true" />
          <h2>Dein Regal ist noch leer</h2>
          <p>Such nach einem Buch und klicke beim Treffer auf „Merken“.</p>
          <Link className="primaer" to="/">Bücher entdecken</Link>
        </div>
      )}
    </section>
  );
}
