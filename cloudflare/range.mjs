/**
 * Cloudflare's static files ignore Range and always answer with the whole file, but Safari
 * only plays a video from a server that answers 206. This cuts the asked part out of the file.
 */
export function partialResponse(request, file, size) {
  const headers = new Headers(file.headers);
  headers.set('Accept-Ranges', 'bytes');
  const whole = () => new Response(file.body, { status: file.status, headers });

  const asked = /^bytes=(\d*)-(\d*)$/.exec((request.headers.get('Range') ?? '').trim());
  if (request.method !== 'GET' || file.status !== 200 || !file.body || !asked || (!asked[1] && !asked[2])) {
    return whole();
  }
  const ifRange = request.headers.get('If-Range');
  if (ifRange && ifRange !== file.headers.get('ETag')) return whole();

  // "bytes=-500" is the last 500 bytes; "bytes=500-" is everything from 500
  const start = asked[1] ? Number(asked[1]) : Math.max(0, size - Number(asked[2]));
  const end = asked[1] && asked[2] ? Math.min(Number(asked[2]), size - 1) : size - 1;
  if (start >= size || start > end) {
    file.body.cancel();
    headers.set('Content-Range', `bytes */${size}`);
    headers.delete('Content-Length');
    return new Response(null, { status: 416, headers });
  }

  headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
  headers.set('Content-Length', String(end - start + 1));
  let part = slice(file.body, start, end + 1);
  // Only exists on Workers, where Content-Length is not sent without it
  if (globalThis.FixedLengthStream) part = part.pipeThrough(new FixedLengthStream(end - start + 1));
  return new Response(part, { status: 206, headers });
}

function slice(body, from, to) {
  const reader = body.getReader();
  let at = 0;
  return new ReadableStream({
    async pull(controller) {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) return controller.close();
        const chunkStart = at;
        at += value.byteLength;
        if (at <= from) continue;
        controller.enqueue(value.subarray(Math.max(0, from - chunkStart), Math.min(value.byteLength, to - chunkStart)));
        if (at >= to) {
          controller.close();
          await reader.cancel();
        }
        return;
      }
    },
    cancel: (reason) => reader.cancel(reason),
  });
}
