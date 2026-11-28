export async function* liesZeilen(stream: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let puffer = '';

  try {
    while (true) {
      const { value, done } = await reader.read();
      puffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
      const zeilen = puffer.split('\n');
      puffer = zeilen.pop() ?? '';
      for (const zeile of zeilen) yield zeile.replace(/\r$/, '');
      if (done) break;
    }
    if (puffer) yield puffer.replace(/\r$/, '');
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
