// The static binding serves whole MP4s. Read only the parts touched by a seek.
export async function serveMedia(request, assets) {
  const headers = new Headers(request.headers);
  const range = headers.get('range');
  const match = /^bytes=(\d*)-(\d*)$/i.exec(range || '');
  headers.delete('range');
  headers.delete('if-range');
  const full = async () => {
    const result = await assets.fetch(new Request(request.url, {method:request.method, headers}));
    const response = new Response(result.body, result);
    if (result.ok) response.headers.set('Accept-Ranges', 'bytes');
    return response;
  };
  if (request.method !== 'GET' || !match || (!match[1] && !match[2])) return full();

  const info = await assets.fetch(new Request(request.url, {method:'HEAD', headers}));
  if (info.status !== 200) return full();
  const ifRange = request.headers.get('if-range');
  if (ifRange && (ifRange.startsWith('W/') ||
      (ifRange !== info.headers.get('etag') && ifRange !== info.headers.get('last-modified')))) return full();

  const folder = new URL(request.url);
  folder.pathname += '.parts/';
  folder.search = '';
  const metadata = await assets.fetch(new URL('index.json', folder));
  if (!metadata.ok) throw new Error('Missing video parts');
  const {size, partSize} = await metadata.json();
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
  if (start > end || start >= size) {
    return new Response(null, {status:416, headers:{'Content-Range':'bytes */' + size}});
  }

  const responseHeaders = new Headers(info.headers);
  responseHeaders.delete('content-encoding');
  responseHeaders.set('Accept-Ranges', 'bytes');
  responseHeaders.set('Content-Range', 'bytes ' + start + '-' + end + '/' + size);
  const length = end - start + 1;
  responseHeaders.set('Content-Length', String(length));
  const stream = new FixedLengthStream(length);
  const writer = stream.writable.getWriter();
  async function writeParts() {
    try {
      for (let offset = start; offset <= end;) {
        const index = Math.floor(offset / partSize);
        const part = await assets.fetch(new URL(index + '.bin', folder));
        if (!part.ok) throw new Error('Missing video part');
        const bytes = new Uint8Array(await part.arrayBuffer());
        const first = offset % partSize;
        const count = Math.min(partSize - first, end - offset + 1);
        if (first + count > bytes.length) throw new Error('Incomplete video part');
        await writer.write(bytes.subarray(first, first + count));
        offset += count;
      }
      await writer.close();
    } catch (error) {
      await writer.abort(error).catch(() => {});
    }
  }
  void writeParts();
  return new Response(stream.readable, {status:206, headers:responseHeaders});
}
