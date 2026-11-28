import { istObjekt, type Buch } from '../src/typen/buch.ts';

interface CacheEintrag {
  bis: number;
  buecher: Buch[];
}

const cache = new Map<string, CacheEintrag>();
const offeneSuchen = new Map<string, Promise<Buch[]>>();
let letzteAnfrage = 0;

function texte(wert: unknown, anzahl: number, laenge: number): string[] {
  return Array.isArray(wert)
    ? wert.filter((text): text is string => typeof text === 'string').slice(0, anzahl).map(text => text.slice(0, laenge))
    : [];
}

export function normalisiereTreffer(daten: unknown): Buch[] {
  if (!istObjekt(daten) || !Array.isArray(daten.docs)) throw new Error('Ungültige Antwort der Buchsuche');
  const buecher = new Map<string, Buch>();
  for (const eintrag of daten.docs) {
    if (!istObjekt(eintrag) || typeof eintrag.key !== 'string' || typeof eintrag.title !== 'string') continue;
    const id = eintrag.key.replace(/^\/works\//, '');
    if (!/^OL\d+W$/.test(id) || buecher.has(id) || !eintrag.title.trim()) continue;
    buecher.set(id, {
      id,
      titel: eintrag.title.trim().slice(0, 300),
      autor: texte(eintrag.author_name, 3, 100).join(', ').slice(0, 300) || 'Autor:in unbekannt',
      jahr: typeof eintrag.first_publish_year === 'number' && Number.isInteger(eintrag.first_publish_year) ? eintrag.first_publish_year : undefined,
      cover: typeof eintrag.cover_i === 'number' && Number.isInteger(eintrag.cover_i) && eintrag.cover_i > 0 ? eintrag.cover_i : undefined,
      themen: texte(eintrag.subject, 5, 100),
    });
  }
  return [...buecher.values()].slice(0, 12);
}

async function ladeTreffer(suche: string): Promise<Buch[]> {
  const url = new URL('https://openlibrary.org/search.json');
  url.search = new URLSearchParams({
    q: suche,
    fields: 'key,title,author_name,first_publish_year,cover_i,subject',
    limit: '12',
  }).toString();
  const antwort = await fetch(url, { signal: AbortSignal.timeout(12_000) });
  if (!antwort.ok) throw new Error('Open Library ist momentan nicht erreichbar');
  return normalisiereTreffer(await antwort.json());
}

export async function sucheBuecher(suche: string): Promise<Buch[]> {
  const schluessel = suche.toLocaleLowerCase('de');
  const bekannt = cache.get(schluessel);
  if (bekannt && bekannt.bis > Date.now()) return bekannt.buecher;
  const offen = offeneSuchen.get(schluessel);
  if (offen) return offen;

  if (Date.now() - letzteAnfrage < 1_050) {
    throw new Error('Bitte warte einen Moment und suche dann erneut.');
  }
  letzteAnfrage = Date.now();
  const anfrage = ladeTreffer(suche);
  offeneSuchen.set(schluessel, anfrage);
  try {
    const buecher = await anfrage;
    if (cache.size >= 100) {
      const aeltester = cache.keys().next().value;
      if (aeltester !== undefined) cache.delete(aeltester);
    }
    cache.set(schluessel, { buecher, bis: Date.now() + 10 * 60_000 });
    return buecher;
  } finally {
    offeneSuchen.delete(schluessel);
  }
}
