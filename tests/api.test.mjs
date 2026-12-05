import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test from 'node:test';
import { erstelleApi } from '../server/api.ts';
import { normalisiereTreffer } from '../server/buchsuche.ts';
import { empfehlungLesen, pruefeAnfrage } from '../server/leseberatung.ts';

const buch = { id: 'OL42W', titel: 'Ein Testbuch', autor: 'A. Beispiel', themen: ['Fantasy'] };
const auswahl = { stimmung: 'Magisch & abenteuerlich', buecher: [buch] };

function geminiEreignisse(...ereignisse) {
  const encoder = new TextEncoder();
  const zeilen = ereignisse.map(ereignis => `data: ${JSON.stringify(ereignis)}\r\n\r\n`);
  const bytes = encoder.encode(zeilen.join(''));
  return new ReadableStream({
    start(controller) {
      for (let start = 0; start < bytes.length; start += 7) controller.enqueue(bytes.slice(start, start + 7));
      controller.close();
    },
  });
}

function geminiTeil(text, finishReason) {
  return { candidates: [{ content: { parts: [{ text }] }, finishReason }] };
}

function geminiAntwort(...teile) {
  return geminiEreignisse(
    ...teile.map((text, index) => geminiTeil(text, index === teile.length - 1 ? 'STOP' : undefined)),
  );
}

test('Open Library: doppelte Treffer zusammenfassen und fehlende Felder auffangen', () => {
  assert.deepEqual(normalisiereTreffer({ docs: [
    { key: '/works/OL42W', title: 'Ein Testbuch' },
    { key: 'OL42W', title: 'Doppelt' },
    { key: 'ungueltig', title: 'Falsche ID' },
  ] }), [{ id: 'OL42W', titel: 'Ein Testbuch', autor: 'Autor:in unbekannt', jahr: undefined, cover: undefined, themen: [] }]);
  assert.throws(() => normalisiereTreffer({}), /Ungültige Antwort/);
});

test('Beratung: ungültige Daten und leere Auswahl ablehnen', () => {
  assert.deepEqual(pruefeAnfrage(auswahl), auswahl);
  assert.equal(pruefeAnfrage({ ...auswahl, stimmung: 'unbekannt' }), null);
  assert.equal(pruefeAnfrage({ ...auswahl, buecher: [] }), null);
  assert.equal(pruefeAnfrage({ ...auswahl, buecher: [{ ...buch, id: 'ungültig' }] }), null);
});

test('Gemini: fragmentierte ID und UTF-8-Text schrittweise weitergeben', async () => {
  const stream = geminiAntwort('OL', '42W\nEine ungewöhnliche', ' Wahl für dich.');
  assert.deepEqual(await Array.fromAsync(empfehlungLesen(stream, [buch])), [
    { art: 'buch', id: buch.id },
    { art: 'text', text: 'Eine ungewöhnliche' },
    { art: 'text', text: ' Wahl für dich.' },
    { art: 'fertig' },
  ]);
});

test('Gemini: Titel außerhalb der Auswahl ablehnen', async () => {
  const ereignisse = await Array.fromAsync(empfehlungLesen(geminiAntwort('OL999W\nEin Tipp'), [buch]));
  assert.equal(ereignisse.length, 1);
  assert.equal(ereignisse[0].art, 'fehler');
});

test('Gemini: abgebrochene oder unvollständige Ausgaben nicht als Erfolg melden', async () => {
  const beginn = geminiTeil('OL42W\nDer Anfang eines Tipps');
  for (const ende of [[], [geminiTeil('', 'MAX_TOKENS')], [{ error: { code: 429 } }]]) {
    const ereignisse = await Array.fromAsync(empfehlungLesen(geminiEreignisse(beginn, ...ende), [buch]));
    assert.equal(ereignisse.at(-1).art, 'fehler');
    assert.ok(!ereignisse.some(ereignis => ereignis.art === 'fertig'));
  }
  const ohneText = await Array.fromAsync(empfehlungLesen(geminiAntwort('OL42W\n'), [buch]));
  assert.equal(ohneText.at(-1).art, 'fehler');
});

async function mitTestServer(konfiguration, pruefen) {
  const api = erstelleApi(konfiguration);
  const server = createServer((req, res) => void api(req, res, () => res.writeHead(404).end()));
  await new Promise((resolve, reject) => server.listen(0, '127.0.0.1', resolve).once('error', reject));
  try {
    await pruefen(`http://127.0.0.1:${server.address().port}/api/beratung`);
  } finally {
    await new Promise((resolve, reject) => server.close(err => err ? reject(err) : resolve()));
  }
}

test('API: eine fehlende Gemini-Konfiguration verständlich melden', async () => {
  await mitTestServer({ apiKey: '', modell: 'unbenutzt' }, async url => {
    const antwort = await fetch(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(auswahl),
    });
    assert.equal(antwort.status, 503);
    assert.match((await antwort.json()).fehler, /Gemini-API-Schlüssel/);
  });
});

test('API: Gemini-Stream über HTTP weitergeben', async t => {
  const clientFetch = globalThis.fetch;
  const gemini = t.mock.method(globalThis, 'fetch', async (url, anfrage) => {
    assert.equal(url, 'https://generativelanguage.googleapis.com/v1beta/models/test-modell:streamGenerateContent?alt=sse');
    assert.equal(anfrage.headers['x-goog-api-key'], 'test-schluessel');
    assert.equal(anfrage.method, 'POST');
    const daten = JSON.parse(anfrage.body);
    assert.deepEqual(JSON.parse(daten.contents[0].parts[0].text), auswahl);
    return new Response(geminiAntwort('OL42W\n', 'Passt zur Stimmung. ', 'Der Tipp bleibt spoilerfrei.'));
  });

  await mitTestServer({ apiKey: 'test-schluessel', modell: 'test-modell' }, async url => {
    const antwort = await clientFetch(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(auswahl),
    });
    assert.equal(antwort.status, 200);
    assert.match(antwort.headers.get('Content-Type'), /application\/x-ndjson/);
    const ausgabe = await antwort.text();
    assert.doesNotMatch(ausgabe, /test-schluessel/);
    assert.deepEqual(ausgabe.trim().split('\n').map(zeile => JSON.parse(zeile)), [
      { art: 'buch', id: buch.id },
      { art: 'text', text: 'Passt zur Stimmung. ' },
      { art: 'text', text: 'Der Tipp bleibt spoilerfrei.' },
      { art: 'fertig' },
    ]);
    assert.equal(gemini.mock.callCount(), 1);
  });
});


test('Beratung: höchstens acht Bücher annehmen und doppelte zusammenfassen', () => {
  const neunBuecher = Array.from({ length: 9 }, (_, i) => ({ ...buch, id: `OL${i + 1}W` }));
  assert.equal(pruefeAnfrage({ ...auswahl, buecher: neunBuecher }), null);
  assert.equal(pruefeAnfrage({ ...auswahl, buecher: neunBuecher.slice(0, 8) }).buecher.length, 8);
  assert.deepEqual(pruefeAnfrage({ ...auswahl, buecher: [buch, buch] }).buecher, [buch]);
});
