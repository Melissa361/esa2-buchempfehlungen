import { useEffect, useRef, useState } from 'react';
import { istObjekt, type Buch, type Stimmung } from '../typen/buch';
import { liesZeilen } from '../utils/stream';

interface Beratung {
  phase: 'bereit' | 'laden' | 'fertig' | 'fehler';
  buch?: Buch;
  text: string;
  fehler?: string;
}

const start: Beratung = { phase: 'bereit', text: '' };

export function useLeseberatung() {
  const [ergebnis, setErgebnis] = useState<Beratung>(start);
  const aktiv = useRef<AbortController | null>(null);
  useEffect(() => () => aktiv.current?.abort(), []);

  function abbrechen(): void {
    aktiv.current?.abort();
    aktiv.current = null;
    setErgebnis(start);
  }

  async function beraten(stimmung: Stimmung, buecher: Buch[]): Promise<void> {
    aktiv.current?.abort();
    const anfrage = new AbortController();
    aktiv.current = anfrage;
    setErgebnis({ phase: 'laden', text: '' });

    let buch: Buch | undefined;
    let text = '';
    try {
      const antwort = await fetch('/api/beratung', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: anfrage.signal,
        body: JSON.stringify({ stimmung, buecher }),
      });
      if (!antwort.ok) {
        const daten: unknown = await antwort.json().catch(() => null);
        throw new Error(istObjekt(daten) && typeof daten.fehler === 'string'
          ? daten.fehler : 'Die Leseberatung konnte nicht gestartet werden.');
      }
      if (!antwort.body) throw new Error('Die Leseberatung hat keine Daten geliefert.');

      for await (const zeile of liesZeilen(antwort.body)) {
        if (!zeile.trim()) continue;
        if (anfrage.signal.aborted) return;
        const daten: unknown = JSON.parse(zeile);
        if (!istObjekt(daten)) continue;
        if (daten.art === 'fehler' && typeof daten.text === 'string') throw new Error(daten.text);
        if (daten.art === 'buch') buch = buecher.find(eintrag => eintrag.id === daten.id);
        if (daten.art === 'text' && buch && typeof daten.text === 'string') text += daten.text;
        if (daten.art === 'fertig' && buch && text.trim()) {
          setErgebnis({ phase: 'fertig', buch, text });
          return;
        }
        setErgebnis({ phase: 'laden', buch, text });
      }
      throw new Error('Die Empfehlung wurde unterbrochen. Versuche es erneut.');
    } catch (fehler) {
      if (!anfrage.signal.aborted) {
        setErgebnis({
          phase: 'fehler',
          text: '',
          fehler: fehler instanceof Error && fehler.name === 'Error' ? fehler.message : 'Die Leseberatung ist gerade nicht erreichbar.',
        });
      }
    } finally {
      if (aktiv.current === anfrage) aktiv.current = null;
    }
  }

  return { ergebnis, beraten, abbrechen };
}
