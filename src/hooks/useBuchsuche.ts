import { useEffect, useState } from 'react';
import { istBuch, istObjekt, type Buch } from '../typen/buch';

type Suchzustand =
  | { art: 'bereit' }
  | { art: 'laden' }
  | { art: 'erfolg'; buecher: Buch[] }
  | { art: 'fehler'; text: string };

interface Suche {
  begriff: string;
  versuch: number;
}

export function useBuchsuche(begriff: string) {
  const [versuch, setVersuch] = useState(0);
  const [ergebnis, setErgebnis] = useState<{ suche: Suche; zustand: Suchzustand }>();
  const suchtext = begriff.trim();

  useEffect(() => {
    if (suchtext.length < 2 || suchtext.length > 120) return;
    const abbruch = new AbortController();
    const signal = AbortSignal.any([abbruch.signal, AbortSignal.timeout(15_000)]);
    async function suchen(): Promise<void> {
      let zustand: Suchzustand;
      try {
        const antwort = await fetch('/api/buecher?' + new URLSearchParams({ q: suchtext }), { signal });
        const daten: unknown = await antwort.json();
        if (!antwort.ok || !istObjekt(daten) || !Array.isArray(daten.buecher) || !daten.buecher.every(istBuch)) {
          throw new Error(istObjekt(daten) && typeof daten.fehler === 'string' ? daten.fehler : 'Die Buchsuche konnte nicht abgeschlossen werden.');
        }
        zustand = { art: 'erfolg', buecher: daten.buecher };
      } catch (fehler) {
        zustand = {
          art: 'fehler',
          text: fehler instanceof Error && fehler.name === 'Error' ? fehler.message : 'Die Buchsuche ist gerade nicht erreichbar.',
        };
      }
      if (!abbruch.signal.aborted) setErgebnis({ suche: { begriff: suchtext, versuch }, zustand });
    }
    void suchen();
    return () => abbruch.abort();
  }, [suchtext, versuch]);

  const zustand: Suchzustand = suchtext.length < 2 || suchtext.length > 120
    ? { art: 'bereit' }
    : ergebnis?.suche.begriff === suchtext && ergebnis.suche.versuch === versuch
      ? ergebnis.zustand
      : { art: 'laden' };
  return { zustand, erneutSuchen: () => setVersuch(wert => wert + 1) };
}
