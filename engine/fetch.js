// Binary assets, either as plain files or packed as {"gz": base64} JSON for hosts that only serve text.
export async function bytes(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); if (!url.endsWith('.json')) return r.arrayBuffer();
  const s = atob((await r.json()).gz), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
