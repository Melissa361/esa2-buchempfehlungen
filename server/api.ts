import type { IncomingMessage, ServerResponse } from 'node:http';
import { sucheBuecher } from './buchsuche.ts';
import { empfehlungLesen, holeGeminiStream, pruefeAnfrage } from './leseberatung.ts';

interface ApiKonfiguration {
  apiKey: string;
  modell: string;
}

function json(res: ServerResponse, status: number, daten: object): void {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(daten));
}

async function leseJson(req: IncomingMessage): Promise<unknown> {
  const teile: Buffer[] = [];
  let bytes = 0;
  for await (const stueck of req.iterator({ destroyOnReturn: false })) {
    const teil = Buffer.isBuffer(stueck) ? stueck : Buffer.from(stueck);
    bytes += teil.length;
    if (bytes > 24_000) {
      req.resume();
      throw new Error('Anfrage zu groß');
    }
    teile.push(teil);
  }
  return JSON.parse(Buffer.concat(teile).toString('utf8'));
}

export function erstelleApi(konfiguration: ApiKonfiguration) {
  let beratungLaeuft = false;

  return async function api(req: IncomingMessage, res: ServerResponse, weiter: () => void): Promise<void> {
    const url = new URL(req.url ?? '/', 'http://localhost');
    if (url.pathname !== '/api/buecher' && url.pathname !== '/api/beratung') {
      weiter();
      return;
    }

    const methode = url.pathname === '/api/buecher' ? 'GET' : 'POST';
    if (req.method !== methode) {
      res.setHeader('Allow', methode);
      json(res, 405, { fehler: 'Diese Anfrage wird nicht unterstützt.' });
      return;
    }

    if (url.pathname === '/api/buecher') {
      const suche = (url.searchParams.get('q') ?? '').trim();
      if (suche.length < 2 || suche.length > 120) {
        json(res, 400, { fehler: 'Gib einen Suchbegriff mit 2 bis 120 Zeichen ein.' });
        return;
      }
      try {
        json(res, 200, { buecher: await sucheBuecher(suche) });
      } catch {
        json(res, 503, { fehler: 'Die Buchsuche ist gerade nicht erreichbar. Warte kurz und versuche es erneut.' });
      }
      return;
    }

    if (req.headers['sec-fetch-site'] === 'cross-site' || !req.headers['content-type']?.startsWith('application/json')) {
      json(res, 403, { fehler: 'Anfragen sind nur über die App möglich.' });
      return;
    }
    if (!konfiguration.apiKey) {
      json(res, 503, { fehler: 'Die Leseberatung braucht einen Gemini-API-Schlüssel. Die Einrichtung steht in der README.' });
      return;
    }
    if (beratungLaeuft) {
      json(res, 429, { fehler: 'Eine Leseberatung läuft bereits. Versuche es gleich erneut.' });
      return;
    }
    beratungLaeuft = true;
    const abbruch = new AbortController();
    const beenden = () => abbruch.abort();
    res.on('close', beenden);
    try {
      const daten = await leseJson(req).catch(() => null);
      const anfrage = pruefeAnfrage(daten);
      if (!anfrage) {
        json(res, 400, { fehler: 'Wähle eine Lesestimmung und bis zu acht gültige Bücher.' });
        return;
      }
      let geminiStream: ReadableStream<Uint8Array>;
      try {
        geminiStream = await holeGeminiStream(
          konfiguration.apiKey, konfiguration.modell, anfrage,
          AbortSignal.any([abbruch.signal, AbortSignal.timeout(35_000)]),
        );
      } catch (fehler) {
        if (!abbruch.signal.aborted) {
          const meldung = fehler instanceof Error && /^(Gemini|Das Gemini|Das eingestellte|Die KI)/.test(fehler.message)
            ? fehler.message : 'Die KI antwortet gerade nicht. Versuche es erneut.';
          json(res, 502, { fehler: meldung });
        }
        return;
      }
      res.writeHead(200, {
        'Content-Type': 'application/x-ndjson; charset=utf-8',
        'Cache-Control': 'no-store, no-transform',
        'X-Accel-Buffering': 'no',
      });
      res.flushHeaders();
      for await (const ereignis of empfehlungLesen(geminiStream, anfrage.buecher)) {
        if (abbruch.signal.aborted) break;
        res.write(JSON.stringify(ereignis) + '\n');
      }
      res.end();
    } catch {
      if (!abbruch.signal.aborted) {
        const text = 'Die Leseberatung wurde unterbrochen. Versuche es erneut.';
        if (res.headersSent) res.end(JSON.stringify({ art: 'fehler', text }) + '\n');
        else json(res, 500, { fehler: text });
      }
    } finally {
      res.off('close', beenden);
      beratungLaeuft = false;
    }
  };
}
