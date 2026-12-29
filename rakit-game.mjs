// Menyatukan kode game (public/kampung/js + vendor) menjadi satu berkas: public/kampung/rakit/game.js.
// Jalankan setiap kali kode game berubah:  npx --yes esbuild@0.25 --version && node rakit-game.mjs
// Server hanya memakai hasil rakitan bila sidiknya sama dengan kode sumber; kalau tidak, ia memakai modul aslinya.
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
const GAME = path.join(import.meta.dirname, 'public', 'kampung');
export function sidikGame(dir = GAME) { const h = crypto.createHash('sha256'); for (const f of ['gaya.css', ...['js', 'vendor'].flatMap(d => fs.readdirSync(path.join(dir, d)).sort().map(x => `${d}/${x}`))]) h.update(f).update(fs.readFileSync(path.join(dir, f))); return h.digest('hex').slice(0, 12); }
if (process.argv[1] === import.meta.filename) {
  const v = sidikGame(), ke = path.join(GAME, 'rakit', 'game.js');
  execFileSync(process.env.ESBUILD || 'npx', [...(process.env.ESBUILD ? [] : ['--yes', 'esbuild@0.25']), path.join(GAME, 'js', 'game.js'), '--bundle', '--format=esm', '--minify', '--target=es2022', '--legal-comments=inline', `--banner:js=/*sidik:${v}*/`, `--outfile=${ke}`], { stdio: 'inherit' });
  console.log(v, Math.round(fs.statSync(ke).size / 1024) + ' KB');
}
