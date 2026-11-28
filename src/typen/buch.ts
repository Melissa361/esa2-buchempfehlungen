export interface Buch {
  id: string;
  titel: string;
  autor: string;
  jahr?: number;
  cover?: number;
  themen: string[];
}

export const lesestatus = ['Will ich lesen', 'Lese ich gerade', 'Gelesen'] as const;
export type Lesestatus = (typeof lesestatus)[number];

export interface RegalEintrag {
  buch: Buch;
  status: Lesestatus;
}

export const stimmungen = ['Düster & spannend', 'Magisch & abenteuerlich', 'Romantisch & leicht', 'Ruhig & nachdenklich'] as const;
export type Stimmung = (typeof stimmungen)[number];

export type BeratungsEreignis =
  | { art: 'buch'; id: string }
  | { art: 'text'; text: string }
  | { art: 'fehler'; text: string }
  | { art: 'fertig' };

export function istObjekt(wert: unknown): wert is Record<string, unknown> {
  return typeof wert === 'object' && wert !== null && !Array.isArray(wert);
}

export function istBuch(wert: unknown): wert is Buch {
  return istObjekt(wert)
    && typeof wert.id === 'string' && /^OL\d+W$/.test(wert.id)
    && typeof wert.titel === 'string' && wert.titel.trim().length > 0 && wert.titel.length <= 300
    && typeof wert.autor === 'string' && wert.autor.length <= 300
    && (wert.jahr === undefined || Number.isInteger(wert.jahr))
    && (wert.cover === undefined || Number.isInteger(wert.cover))
    && Array.isArray(wert.themen) && wert.themen.length <= 5
    && wert.themen.every((thema: unknown) => typeof thema === 'string' && thema.length <= 100);
}
