import { useEffect, useState } from 'react';
import { istBuch, istObjekt, lesestatus, type Buch, type Lesestatus, type RegalEintrag } from '../typen/buch';

const speicherSchluessel = 'zwischen-den-zeilen:leseregal-v1';

function ladeRegal(): RegalEintrag[] {
  try {
    const daten: unknown = JSON.parse(localStorage.getItem(speicherSchluessel) ?? '[]');
    if (Array.isArray(daten)) return daten.filter((eintrag): eintrag is RegalEintrag =>
      istObjekt(eintrag) && istBuch(eintrag.buch) && lesestatus.some(status => status === eintrag.status),
    );
  } catch {
    // Ein gesperrter oder beschädigter Browserspeicher darf den Start nicht verhindern.
  }
  return [];
}

export function useLeseregal() {
  const [regal, setRegal] = useState(ladeRegal);
  const [speicherFehler, setSpeicherFehler] = useState(false);
  useEffect(() => {
    try {
      localStorage.setItem(speicherSchluessel, JSON.stringify(regal));
      setSpeicherFehler(false);
    } catch {
      setSpeicherFehler(true);
    }
  }, [regal]);

  function merken(buch: Buch): void {
    setRegal(alt => alt.some(eintrag => eintrag.buch.id === buch.id) ? alt : [...alt, { buch, status: 'Will ich lesen' }]);
  }
  function entfernen(id: string): void {
    setRegal(alt => alt.filter(eintrag => eintrag.buch.id !== id));
  }
  function statusSetzen(id: string, status: Lesestatus): void {
    setRegal(alt => alt.map(eintrag => eintrag.buch.id === id ? { ...eintrag, status } : eintrag));
  }

  return { regal, speichernMoeglich: !speicherFehler, merken, entfernen, statusSetzen };
}

export type Leseregal = ReturnType<typeof useLeseregal>;
