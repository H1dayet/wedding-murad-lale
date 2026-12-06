// Runs only for the cover video (see run_worker_first in wrangler.jsonc).
// iPhone Safari plays <video> only if the server answers Range requests with 206 Partial Content;
// Cloudflare's static assets reply 200 with the whole file, so Safari would refuse the video.
// ponytail: buffers the whole file per request; fine for a ~1 MB clip, stream it if videos get big
export default {
  async fetch(request, env) {
    const res = await env.ASSETS.fetch(request);
    const m = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range') || '');
    if (!m || res.status !== 200) return res;

    const body = await res.arrayBuffer();
    const size = body.byteLength;
    let start;
    let end;
    if (m[1] === '') {                       // "bytes=-500": the last 500 bytes
      start = Math.max(0, size - Number(m[2]));
      end = size - 1;
    } else {
      start = Number(m[1]);
      end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1);
    }
    if (start > end || start >= size) {
      return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
    }
    const headers = new Headers(res.headers);
    headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
    headers.set('Content-Length', String(end - start + 1));
    headers.set('Accept-Ranges', 'bytes');
    return new Response(body.slice(start, end + 1), { status: 206, headers });
  },
};
