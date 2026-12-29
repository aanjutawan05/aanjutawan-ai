// Pemberitahuan ke HP pemain (Web Push), tanpa paket tambahan. Pemain harus mengizinkan dulu, dan bisa mematikannya kapan saja.
// Sandi VAPID dibuat sendiri sekali di <data>/kampung-warga/kunci-kabar.json dan tidak ikut dalam unduhan backup.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
const HARI = 864e5, ID = /^[0-9a-f]{12}$/, b64 = b => Buffer.from(b).toString('base64url'), un = s => Buffer.from(s, 'base64url');
// hanya layanan resmi milik browser, supaya server tidak bisa disuruh membuka alamat lain
const TUAN = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/;
const hkdf = (garam, ikm, info, n) => Buffer.from(crypto.hkdfSync('sha256', ikm, garam, info, n));
/* RFC 8291 (aes128gcm); kunci dan garam bisa diisi untuk pengujian */
export function sandi(isi, p256dh, auth, uji = {}) {
  const e = crypto.createECDH('prime256v1'); if (uji.kunci) e.setPrivateKey(uji.kunci); else e.generateKeys(); const pub = e.getPublicKey(), ua = un(p256dh), garam = uji.garam || crypto.randomBytes(16);
  const ikm = hkdf(un(auth), e.computeSecret(ua), Buffer.concat([Buffer.from('WebPush: info\0'), ua, pub]), 32), kunci = hkdf(garam, ikm, 'Content-Encoding: aes128gcm\0', 16), nonce = hkdf(garam, ikm, 'Content-Encoding: nonce\0', 12);
  const c = crypto.createCipheriv('aes-128-gcm', kunci, nonce), badan = Buffer.concat([c.update(Buffer.concat([Buffer.from(isi), Buffer.from([2])])), c.final(), c.getAuthTag()]), rs = Buffer.alloc(4); rs.writeUInt32BE(4096); return Buffer.concat([garam, rs, Buffer.from([pub.length]), pub, badan]);
}
export function bukaKabar(folder, b, kirimF = fetch) {
  const F = path.join(folder, 'kampung-warga', 'kunci-kabar.json'); let k = null;
  const kunci = () => { if (k) return k; try { k = JSON.parse(fs.readFileSync(F, 'utf8')); } catch { const { privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' }), j = privateKey.export({ format: 'jwk' }); k = { jwk: j, pub: b64(Buffer.concat([Buffer.from([4]), un(j.x), un(j.y)])) }; fs.mkdirSync(path.dirname(F), { recursive: true }); try { fs.writeFileSync(F, JSON.stringify(k), { flag: 'wx', mode: 0o600 }); } catch { k = JSON.parse(fs.readFileSync(F, 'utf8')); } } return k; };
  const tanda = tuan => { const q = kunci(), d = `${b64('{"typ":"JWT","alg":"ES256"}')}.${b64(JSON.stringify({ aud: tuan, exp: Math.floor(Date.now() / 1000) + 43200, sub: 'https://aanjutawan.com/kampung/' }))}`; return `vapid t=${d}.${b64(crypto.sign('sha256', Buffer.from(d), { key: crypto.createPrivateKey({ key: q.jwk, format: 'jwk' }), dsaEncoding: 'ieee-p1363' }))}, k=${q.pub}`; };
  const jam = (q, t = Date.now()) => ((t / 36e5 + q.z) % 24 + 24) % 24, hari = (q, t = Date.now()) => Math.floor((t / 36e5 + q.z) / 24);
  async function kirim(i, jenis, isi, jeda) {
    const o = b.baca(), q = o.a[i], t = Date.now(); if (!q || jam(q) < 7 || jam(q) >= 21 || t - (q.k[jenis] || 0) < jeda) return false; q.k[jenis] = t; b.tulis(o);
    try { const u = new URL(q.e), r = await kirimF(q.e, { method: 'POST', headers: { TTL: '14400', 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', Authorization: tanda(u.origin) }, body: sandi(JSON.stringify(isi), q.p, q.s), signal: AbortSignal.timeout(10000), redirect: 'error' }); if (r.status === 404 || r.status === 410) { const o = b.baca(); if (o.a[i]?.e === q.e) { delete o.a[i]; b.tulis(o); } } else if (r.status >= 400) console.error('Pemberitahuan ditolak:', u.host, r.status); return r.status < 300; } catch (e) { console.error('Pemberitahuan gagal:', e.message); return false; }
  }
  return {
    kunci: () => kunci().pub, ada: i => !!b.baca(false).a[i], hapus(i) { const o = b.baca(); if (o.a[i]) { delete o.a[i]; b.tulis(o); } },
    simpan(i, s, z, d) {
      let u; try { u = new URL(s.endpoint); } catch { return false; } const p = s.keys?.p256dh, a = s.keys?.auth; if (u.protocol !== 'https:' || u.port || !TUAN.test(u.hostname) || s.endpoint.length > 600 || typeof p !== 'string' || un(p).length !== 65 || un(p)[0] !== 4 || typeof a !== 'string' || un(a).length !== 16) return false;
      const o = b.baca(); for (const j in o.a) if (j !== i && o.a[j].e === s.endpoint) delete o.a[j]; o.a[i] = { e: s.endpoint, p, s: a, z: Number.isFinite(z) ? Math.max(-12, Math.min(14, z)) : 7, d: (Array.isArray(d) ? d : []).filter(x => typeof x === 'string' && ID.test(x)).slice(0, 60), t: Date.now(), k: o.a[i]?.k || {} }; const ks = Object.keys(o.a); if (ks.length > 5000) delete o.a[ks.sort((x, y) => o.a[x].t - o.a[y].t)[0]]; b.tulis(o); return true;
    },
    /* dilihat: pemain sedang bermain, jadi hari ini tidak perlu diingatkan */
    dilihat(i) { const o = b.baca(false), q = o.a[i]; if (q && Date.now() - q.t > 36e5) { q.t = Date.now(); b.tulis(o); } },
    kios: (i, nama, barang) => kirim(i, 'kios', { t: 'Kiosmu laku!', b: `${nama} membeli ${barang}. Uangnya menunggu di laci.` }, 18e5),
    teman(i, dari, nama, desa) { const q = b.baca(false).a[i]; return q?.d.includes(dari) ? kirim(i, 'teman', { t: `${nama} sedang bermain`, b: 'Susul temanmu ke desanya, yuk!' }, 3 * 36e5) : false; },
    ajak: (i, nama) => kirim(i, 'ajak', { t: 'Temanmu sudah bergabung', b: `${nama} masuk lewat ajakanmu. Hadiahmu siap diambil.` }, 6e5),
    /* sekali sehari pada sore hari, dan berhenti sendiri bila pemain sudah dua minggu tidak datang */
    async ingatkan() { const o = b.baca(), t = Date.now(); for (const i of Object.keys(o.a)) { const q = o.a[i]; if (jam(q) < 16 || jam(q) >= 20 || hari(q, q.t) === hari(q) || t - q.t > 14 * HARI) continue; await kirim(i, 'harian', { t: 'Hadiah harianmu menunggu', b: 'Mampir sebentar supaya hadiahnya terus naik.' }, 20 * 36e5); } },
  };
}
