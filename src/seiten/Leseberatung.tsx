import { useState, type FormEvent } from 'react';
import { Bookmark, Check, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import Buchkarte from '../komponenten/Buchkarte';
import { useLeseberatung } from '../hooks/useLeseberatung';
import type { Leseregal } from '../hooks/useLeseregal';
import { stimmungen, type Buch, type Stimmung } from '../typen/buch';

interface LeseberatungProps {
  treffer: Buch[];
  leseregal: Leseregal;
}

export default function Leseberatung({ treffer, leseregal }: LeseberatungProps) {
  const { ergebnis, beraten, abbrechen } = useLeseberatung();
  const [stimmung, setStimmung] = useState<Stimmung>(stimmungen[0]);
  const [quelle, setQuelle] = useState<'suche' | 'regal'>(treffer.length ? 'suche' : 'regal');
  const vorgemerkt = leseregal.regal.filter(eintrag => eintrag.status === 'Will ich lesen').map(eintrag => eintrag.buch);
  const auswahl = (quelle === 'suche' ? treffer : vorgemerkt).slice(0, 8);
  const beschaeftigt = ergebnis.phase === 'laden';
  const tipp = ergebnis.buch;
  const gemerkt = tipp && leseregal.regal.some(eintrag => eintrag.buch.id === tipp.id);

  function absenden(e: FormEvent<HTMLFormElement>): void {
    e.preventDefault();
    if (auswahl.length > 0 && !beschaeftigt) void beraten(stimmung, auswahl);
  }

  return (
    <section className="rahmen seite innenseite" aria-labelledby="beratung-titel">
      <h1 id="beratung-titel">Leseberatung</h1>
      <p className="intro">Wähle eine Stimmung. Die Leseberatung wählt mithilfe von Gemini einen passenden Titel aus deiner Auswahl und erklärt spoilerfrei, warum er dazu passt.</p>
      <div className="beratungsfeld">
        <form onSubmit={absenden}>
          <fieldset disabled={beschaeftigt}>
            <legend>Was möchtest du lesen?</legend>
            <div className="form-spalten">
              <label>Lesestimmung
                <select value={stimmung} onChange={e => {
                  setStimmung(stimmungen.find(wert => wert === e.target.value) ?? stimmungen[0]);
                  abbrechen();
                }}>{stimmungen.map(wert => <option key={wert}>{wert}</option>)}</select>
              </label>
              <label>Buchauswahl
                <select value={quelle} onChange={e => {
                  setQuelle(e.target.value === 'suche' ? 'suche' : 'regal');
                  abbrechen();
                }}>
                  <option value="suche">Letzte Buchsuche</option>
                  <option value="regal">Regal: Will ich lesen</option>
                </select>
              </label>
            </div>
          </fieldset>
          {auswahl.length === 0 ? (
            <p className="hinweis">Hier gibt es noch keine Bücher. <Link to="/">Starte eine Buchsuche</Link> oder merke dir einen Titel.</p>
          ) : (
            <details>
              <summary>{auswahl.length} {auswahl.length === 1 ? 'Buch' : 'Bücher'} in der Auswahl</summary>
              <ul>{auswahl.map(buch => <li key={buch.id}>{buch.titel} · {buch.autor}</li>)}</ul>
            </details>
          )}
          <div className="buchaktionen">
            <button type="submit" className="primaer" disabled={auswahl.length === 0 || beschaeftigt}><Sparkles size={19} aria-hidden="true" /> Lesetipp finden</button>
            {beschaeftigt && <button type="button" className="sekundaer" onClick={abbrechen}>Abbrechen</button>}
          </div>
          <p className="leise datennotiz">Für den Tipp werden deine gewählte Stimmung und die Angaben zu diesen Büchern an die Gemini-API von Google übermittelt.</p>
        </form>
      </div>
      <p className="nur-vorlesen" role="status">{beschaeftigt ? 'Der Lesetipp wird erstellt.' : ergebnis.phase === 'fertig' ? 'Der Lesetipp ist fertig.' : ''}</p>
      {beschaeftigt && !tipp && <p className="hinweis">Der Lesetipp wird erstellt …</p>}
      {ergebnis.phase === 'fehler' && <p className="hinweis fehler" role="alert">{ergebnis.fehler}</p>}
      {tipp && (
        <section className="tipp" aria-labelledby="tipp-titel" aria-busy={beschaeftigt}>
          <h2 id="tipp-titel">Dein Lesetipp</h2>
          <Buchkarte buch={tipp} aktionen={(
            <button type="button" className="sekundaer" disabled={Boolean(gemerkt)} onClick={() => leseregal.merken(tipp)}>
              {gemerkt ? <Check size={16} aria-hidden="true" /> : <Bookmark size={16} aria-hidden="true" />}
              {gemerkt ? 'Im Regal' : 'Merken'}
            </button>
          )} />
          <p className="begruendung">{ergebnis.text}{beschaeftigt && <span aria-hidden="true"> ▍</span>}</p>
        </section>
      )}
    </section>
  );
}
