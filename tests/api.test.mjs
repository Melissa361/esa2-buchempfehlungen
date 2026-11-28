import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test from 'node:test';
import { erstelleApi } from '../server/api.ts';
import { normalisiereTreffer } from '../server/buchsuche.ts';
import { empfehlungLesen, pruefeAnfrage } from '../server/leseberatung.ts';

const buch = { id: 'OL42W', titel: 'Ein Testbuch', autor: 'A. Beispiel', themen: ['Fantasy'] };
const auswahl = { stimmung: 'Magisch & abenteuerlich', buecher: [buch] };

function openAIEreignisse(...ereignisse) {
  const encoder = new TextEncoder();
  const zeilen = ereignisse.map(ereignis =>
    `event: ${ereignis.type}\r\ndata: ${JSON.stringify(ereignis)}\r\n\r\n`,
  );
  const bytes = encoder.encode(zeilen.join(''));
  return new ReadableStream({
    start(controller) {
      for (let start = 0; start < bytes.length; start += 7) controller.enqueue(bytes.slice(start, start + 7));
      controller.close();
    },
  });
}

function openAIAntwort(...teile) {
  return openAIEreignisse(
    { type: 'response.created' },
    ...teile.map(delta => ({ type: 'response.output_text.delta', delta })),
    { type: 'response.completed' },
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

test('OpenAI: fragmentierte ID und UTF-8-Text schrittweise weitergeben', async () => {
  const stream = openAIAntwort('OL', '42W\nEine ungewöhnliche', ' Wahl für dich.');
  assert.deepEqual(await Array.fromAsync(empfehlungLesen(stream, [buch])), [
    { art: 'buch', id: buch.id },
    { art: 'text', text: 'Eine ungewöhnliche' },
    { art: 'text', text: ' Wahl für dich.' },
    { art: 'fertig' },
  ]);
});

test('OpenAI: Titel außerhalb der Auswahl ablehnen', async () => {
  const ereignisse = await Array.fromAsync(empfehlungLesen(openAIAntwort('OL999W\nEin Tipp'), [buch]));
  assert.equal(ereignisse.length, 1);
  assert.equal(ereignisse[0].art, 'fehler');
});

test('OpenAI: abgebrochene oder unvollständige Ausgaben nicht als Erfolg melden', async () => {
  const beginn = { type: 'response.output_text.delta', delta: 'OL42W\nDer Anfang eines Tipps' };
  for (const ende of [[], [{ type: 'response.incomplete' }], [{ type: 'response.failed' }]]) {
    const ereignisse = await Array.fromAsync(empfehlungLesen(openAIEreignisse(beginn, ...ende), [buch]));
    assert.equal(ereignisse.at(-1).art, 'fehler');
    assert.ok(!ereignisse.some(ereignis => ereignis.art === 'fertig'));
  }
  const ohneText = await Array.fromAsync(empfehlungLesen(openAIAntwort('OL42W\n'), [buch]));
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

test('API: eine fehlende OpenAI-Konfiguration verständlich melden', async () => {
  await mitTestServer({ apiKey: '', modell: 'unbenutzt' }, async url => {
    const antwort = await fetch(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(auswahl),
    });
    assert.equal(antwort.status, 503);
    assert.match((await antwort.json()).fehler, /OpenAI-API-Schlüssel/);
  });
});

test('API: OpenAI-Stream über HTTP weitergeben', async t => {
  const clientFetch = globalThis.fetch;
  const openai = t.mock.method(globalThis, 'fetch', async (url, anfrage) => {
    assert.equal(url, 'https://api.openai.com/v1/responses');
    assert.equal(anfrage.headers.Authorization, 'Bearer test-schluessel');
    assert.equal(anfrage.method, 'POST');
    const daten = JSON.parse(anfrage.body);
    assert.equal(daten.model, 'test-modell');
    assert.equal(daten.stream, true);
    assert.equal(daten.store, false);
    assert.deepEqual(JSON.parse(daten.input), auswahl);
    return new Response(openAIAntwort('OL42W\n', 'Passt zur Stimmung. ', 'Der Tipp bleibt spoilerfrei.'));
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
    assert.equal(openai.mock.callCount(), 1);
  });
});
