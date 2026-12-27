// Gabungkan perubahan dua orang pada lagu yang sama (tiga arah: versi bersama terakhir, versiku, versi teman).
const objek = v => v && typeof v === 'object' && !Array.isArray(v), berId = v => Array.isArray(v) && v.length > 0 && v.every(x => objek(x) && x.id);
export function sama(a, b) {
  if (a === b) return true; if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) return a.length === b.length && a.every((v, i) => sama(v, b[i]));
  const k = Object.keys(a).filter(k => a[k] !== undefined), l = Object.keys(b).filter(k => b[k] !== undefined); return k.length === l.length && k.every(k => sama(a[k], b[k]));
}
// Kalau dua-duanya mengubah hal yang persis sama, versi "aku" yang dipakai
export function gabung(dasar, aku, dia) {
  if (sama(aku, dasar)) return dia; if (sama(dia, dasar) || sama(aku, dia)) return aku;
  if ([aku, dia].every(v => Array.isArray(v) && (!v.length || berId(v))) && (berId(aku) || berId(dia))) {
    const D = new Map((berId(dasar) ? dasar : []).map(x => [x.id, x])), A = new Map(aku.map(x => [x.id, x])), O = new Map(dia.map(x => [x.id, x]));
    const pakai = i => { const d = D.get(i), a = A.get(i), o = O.get(i); if (a && o) return gabung(d, a, o); const s = a || o; return d && sama(s, d) ? null : s; }; // terhapus di satu pihak dan tidak diubah pihak lain
    const urutAku = !sama(aku.map(x => x.id).filter(i => D.has(i)), [...D.keys()].filter(i => A.has(i))), [satu, dua] = urutAku ? [aku, dia] : [dia, aku], h = satu.map(x => x.id);
    dua.forEach((x, i) => { if (!h.includes(x.id)) { const s = i ? h.indexOf(dua[i - 1].id) : -1; h.splice(i && s < 0 ? h.length : s + 1, 0, x.id); } }); return h.map(pakai).filter(Boolean);
  }
  if (objek(aku) && objek(dia)) { const d = objek(dasar) ? dasar : {}, h = {}; for (const k of new Set([...Object.keys(dia), ...Object.keys(aku)])) { const v = gabung(d[k], aku[k], dia[k]); if (v !== undefined) h[k] = v; } return h; }
  return aku;
}
// Salin isi b ke a tanpa mengganti objek a, supaya panel yang sedang terbuka tetap menunjuk track yang sama
export function tuang(a, b, tetap = []) {
  for (const k of Object.keys(a)) if (!(k in b) && !tetap.includes(k)) delete a[k];
  for (const k in b) { if (tetap.includes(k)) continue; const x = a[k], y = b[k]; if (objek(x) && objek(y)) tuang(x, y); else if (berId(y) && Array.isArray(x)) { const m = new Map(x.map(v => [v.id, v])); a[k] = y.map(v => m.has(v.id) ? tuang(m.get(v.id), v, tetap) : v); } else a[k] = y; } return a;
}
