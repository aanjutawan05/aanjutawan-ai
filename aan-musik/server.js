// Server file statis tanpa dependensi. Semua lagu tersimpan di perangkat pengguna.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AKAR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
const TIPE = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

export const server = http.createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405).end();
  try {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = path.join(AKAR, p);
    if (!file.startsWith(AKAR + path.sep) || p.includes('\0')) return res.writeHead(404).end();
    const isi = await readFile(file);
    res.writeHead(200, {
      'Content-Type': TIPE[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      'Permissions-Policy': 'microphone=(self)',
    });
    res.end(req.method === 'HEAD' ? undefined : isi);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Tidak ditemukan');
  }
});

// cPanel (Passenger) memuat file ini lewat jalurnya sendiri, jadi cukup NODE_ENV=test yang menahan listen.
if (process.env.NODE_ENV !== 'test') {
  const port = process.env.PORT || 3100;
  server.listen(port, () => console.log('Aan Musik jalan di http://localhost:' + port));
}
