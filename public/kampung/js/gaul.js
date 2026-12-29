// Bergaul: gerak tubuh, obrolan bertopik, keakraban, dan permainan bersama. Berlaku untuk warga (langsung) dan pemain sungguhan (harus disetujui dulu).
const jeda = ms => new Promise(r => setTimeout(r, ms)), pilih = a => a[Math.random() * a.length | 0];
// jr = jarak berdiri, p/w = gerak pemain/lawan, min = keakraban minimum, besar = hanya untuk orang dewasa
const GERAK = {
  jabat: { n: 'Jabat tangan', jr: .95, p: 'jabat', w: 'jabat', lama: 3, k: 'Berkenalan dengan sopan', kata: ['Senang bertemu denganmu.', 'Salam kenal, ya!', 'Tanganmu hangat sekali.'] },
  tos: { n: 'Tos', jr: .82, p: 'tos', w: 'tos', lama: 2.6, k: 'Tepuk telapak tangan', kata: ['Mantap!', 'Tos dulu!', 'Kompak kita!'] },
  pundak: { n: 'Tepuk pundak', jr: .78, p: 'pundak', w: 'angguk', lama: 3, k: 'Memberi semangat', kata: ['Makasih, jadi semangat lagi.', 'Kamu perhatian sekali.'], besar: 1 },
  rangkul: { n: 'Rangkul pundak', jr: .5, samping: 1, p: 'rangkul', w: 'rangkulk', lama: 4.2, k: 'Berdiri berdampingan', kata: ['Teman sejati!', 'Ayo foto dulu!'], min: 10, besar: 1 },
  peluk: { n: 'Peluk', jr: .42, p: 'peluk', w: 'peluk', lama: 3, k: 'Untuk teman dekat', kata: ['Aku senang punya teman sepertimu.', 'Terharu aku.'], min: 25, besar: 1, warga: 1 },
  salim: { n: 'Salim', jr: .85, p: 'salim', w: 'salimt', lama: 3, k: 'Cium tangan orang yang lebih tua', kata: ['Anak baik. Sehat selalu, ya.', 'Sopan sekali kamu.'], besar: 1, warga: 1 },
  hormat: { n: 'Salam hormat', jr: 1.4, p: 'hormat', w: 'hormat', lama: 2.8, k: 'Menangkupkan kedua tangan', kata: ['Salam hormat juga.', 'Terima kasih.'] },
  joget: { n: 'Joget bersama', jr: 1.5, pose: 'tari', lama: 6, k: 'Goyang bareng', kata: ['Asyik! Lagi, lagi!', 'Goyanganmu boleh juga!'] },
  tawa: { n: 'Tertawa bersama', jr: 1.2, p: 'tawa', w: 'tawa', lama: 3, k: 'Karena ada yang lucu', kata: ['Hahaha! Sakit perutku.', 'Kamu lucu sekali!'] },
  sorak: { n: 'Bersorak', jr: 1.3, p: 'sorak', w: 'sorak', lama: 2.8, k: 'Angkat tangan tinggi-tinggi', kata: ['Horeee!', 'Indonesia bisa!'] },
};
export const DIRI = [['dadah', 'Melambai'], ['hormat', 'Salam hormat'], ['tepuk', 'Bertepuk tangan'], ['tawa', 'Tertawa'], ['tunjuk', 'Menunjuk ke depan'], ['sorak', 'Bersorak'], ['angguk', 'Mengangguk'], ['nyanyi', 'Bernyanyi']];
export const LUCU = ['Kenapa ayam menyeberang jalan? Karena jembatannya belum jadi!', 'Ikan apa yang suka berhenti? Ikan pause!', 'Kenapa sepeda tidak bisa berdiri sendiri? Karena sudah dua lelah!', 'Sayur apa yang paling dingin? Kembang cold!', 'Bebek apa yang jalannya selalu muter ke kiri? Bebek dikunci stang!', 'Kenapa zombi menyerangnya bareng-bareng? Kalau sendiri namanya zomblo!', 'Hewan apa yang paling kaya? Beruang!', 'Kopi apa yang paling pahit? Kopi-kir dia setia!', 'Pintu apa yang didorong sepuluh orang tidak terbuka? Pintu yang ada tulisannya: tarik!'];
const TEBAK = [['Punya kaki empat tapi tidak bisa berjalan. Apakah aku?', ['Meja', 'Kucing', 'Kuda']], ['Makin diisi makin ringan. Apakah aku?', ['Balon', 'Ember', 'Karung']], ['Kalau disebut namanya langsung hilang. Apakah aku?', ['Sepi', 'Bayangan', 'Angin']], ['Punya leher tapi tidak punya kepala. Apakah aku?', ['Botol', 'Jerapah', 'Ayam']], ['Dibuang saat dipakai, disimpan saat tidak dipakai. Apakah aku?', ['Jangkar', 'Sampah', 'Payung']], ['Naik terus tidak pernah turun. Apakah aku?', ['Umur', 'Layang-layang', 'Air laut']], ['Punya banyak gigi tapi tidak menggigit. Apakah aku?', ['Sisir', 'Buaya', 'Gergaji mesin']], ['Selalu datang tapi tidak pernah tiba. Apakah aku?', ['Besok', 'Kereta', 'Hujan']], ['Rumahnya dibawa ke mana-mana. Apakah aku?', ['Siput', 'Burung', 'Semut']]];
const TOPIK = [
  ['kabar', 'Tanya kabar', 'Apa kabar hari ini?', (w, L) => ['Alhamdulillah sehat. Kamu sendiri bagaimana?', 'Baik, cuma sedikit lelah habis kerja.', `Baik sekali. Udara ${L.desa} bikin betah.`]],
  ['kerja', 'Tanya pekerjaannya', 'Sibuk apa sekarang?', w => ({ petani: ['Lagi menunggu panen. Doakan hasilnya bagus.'], 'penjual warung': ['Dari subuh sudah masak. Capek, tapi senang lihat orang makan lahap.'], guru: ['Menyiapkan ujian. Murid-murid makin pintar.'], bidan: ['Banyak bayi lahir bulan ini. Ramai kampung kita!'], penumpang: ['Mau menengok saudara. Sudah lama tidak pulang.', 'Mau cari kerja di sana. Doakan, ya.'], pramugari: ['Terbang keliling Indonesia setiap hari. Seru!'], 'anak kampung': ['Aku sekolah, Kak. Tapi lebih suka main bola!'] }[w.kerja] || (/sopir|nakhoda|kernet|kondektur/.test(w.kerja) ? ['Sudah belasan tahun di jalan. Hafal semua tikungan.', 'Yang penting penumpang selamat sampai tujuan.'] : ['Bantu-bantu tetangga saja hari ini.', 'Baru pulang dari pasar.', 'Mengurus kebun kecil di belakang rumah.'])),],
  ['lucu', 'Bercanda', () => pilih(LUCU), () => ['Hahaha! Ada-ada saja kamu.', 'Aduh, garing! Tapi aku ketawa juga.', 'Hahaha! Nanti aku ceritakan ke orang rumah.'], 'tawa'],
  ['puji', 'Memuji', () => pilih(['Bajunya bagus sekali hari ini!', 'Kamu orangnya ramah, ya.', 'Senyummu bikin suasana cerah.']), () => ['Ah, bisa saja. Jadi malu.', 'Terima kasih! Kamu juga.', 'Wah, jadi semangat aku.'], 'hormat'],
  ['kampung', 'Tanya tentang kampung', 'Apa yang menarik di sini?', (w, L) => [`Coba ${L.budaya.makan}. Rasanya tidak ada duanya.`, `Kalau ada ${L.budaya.seni}, semua orang kumpul di panggung.`, `${L.desa} ini masuk Kecamatan ${L.kec}. Warganya rukun.`]],
  ['curhat', 'Curhat', () => pilih(['Aku lagi capek kerja terus.', 'Aku kangen rumah.', 'Aku mau punya rumah besar.']), () => ['Pelan-pelan saja. Istirahat juga penting.', 'Semangat! Rezeki tidak ke mana.', 'Kalau butuh teman cerita, aku ada di sini.'], 'angguk'],
];
const SUIT = ['Gajah', 'Orang', 'Semut'], SK = ['Jempol. Menang lawan orang', 'Telunjuk. Menang lawan semut', 'Kelingking. Menang lawan gajah'], menang = (a, b) => a === b ? 0 : (b - a + 3) % 3 === 1 ? 1 : -1;
export function buatGaul(K) {
  const { pos, esc, panel, tutup, kabar, bunyi, pemain } = K, sudahHari = new Set(); let selesaiP = 0, aktif = [], waktu = 0, ajakanku = null, suitO = null, kejarO = null, teman = null, bolaan = null, elA = null, tA = 0;
  const kunci = w => K.L().kode + w.nama, akrab = w => K.S().akrab?.[w.id || kunci(w)] || 0, sebutan = n => n >= 60 ? 'Sahabat' : n >= 25 ? 'Teman dekat' : n >= 10 ? 'Teman' : n ? 'Kenalan' : 'Baru kenal';
  const dekat = (w, n, id = '') => { const h = K.hari() + kunci(w) + id, S = K.S(); if (sudahHari.has(h)) return; sudahHari.add(h); const a = S.akrab ||= {}, k = w.id || kunci(w), lalu = sebutan(a[k] || 0); a[k] = Math.min(100, (a[k] || 0) + n); const ks = Object.keys(a); if (ks.length > 300) delete a[ks[0]]; K.ubah({ senang: 3 }); if (sebutan(a[k]) !== lalu) setTimeout(() => kabar(`${w.nama} sekarang ${sebutan(a[k]).toLowerCase()}mu!`, 'baik'), 1500); K.simpan(); };
  const duduk = w => ['duduk', 'setir', 'lesehan', 'makan', 'baca', 'ngetik', 'naik'].includes(w.o.pose);
  /* gerak bertumpuk; pose menggantikan sikap dasar (joget) dan dikembalikan sesudahnya */
  function mainkan(o, aksi, lama, pose) { const a = { o, hingga: waktu + lama, lalu: null }; if (pose && !['duduk', 'setir'].includes(o.pose)) { a.lalu = o.pose; a.pose = o.pose = pose; } else o.aksi = aksi || (pose ? 'sorak' : ''); aktif = aktif.filter(q => q.o !== o); aktif.push(a); }
  const akuMain = (g, lama = g.lama) => { mainkan(K.P(), g.p, lama, g.pose); K.sibuk(lama); };
  /* letakkan pemain pada jarak yang pas: berhadapan, atau berdampingan menghadap kamera */
  function hadap(w, g, sudut) {
    if (K.kend()) K.turun(); const ds = K.dudukS(); if (ds) { if (Math.hypot(w.x - pos.x, w.z - pos.z) < 2.6) return; K.berdiri(); }
    const dx = pos.x - w.x, dz = pos.z - w.z, d = Math.hypot(dx, dz) || 1; if (g.samping) { const a = sudut ?? K.yaw(); pos.x = w.x + Math.cos(a) * g.jr; pos.z = w.z - Math.sin(a) * g.jr; K.arah(a); return a; }
    if (duduk(w)) { if (d > 1.8) { pos.x = w.x + Math.sin(w.a) * 1; pos.z = w.z + Math.cos(w.a) * 1; } K.arah(Math.atan2(w.x - pos.x, w.z - pos.z)); return; }
    const a = Math.atan2(dx, dz); pos.x = w.x + dx / d * g.jr; pos.z = w.z + dz / d * g.jr; K.arah(a + Math.PI); return a;
  }
  function tindak(w, id) {
    const g = GERAK[id]; if (akrab(w) < (g.min || 0)) { w.kata = [pilih(['Kita kenalan dulu, ya.', 'Hehe, kita belum seakrab itu.']), 4]; return kabar(`Akrabkan diri dulu dengan ${w.nama}. Mengobrol dan jabat tangan akan membantu.`); }
    const a = hadap(w, g); if (a !== undefined && !duduk(w)) { w.a = a; w.kunci = waktu + g.lama; } w.diam = g.lama + 1.5; akuMain(g); mainkan(w.o, g.w, g.lama, g.pose); bunyi.klik(); if (id === 'tos') setTimeout(() => bunyi.klik(), 900);
    setTimeout(() => { if (w.o.akar.parent) w.kata = [pilih(g.kata), 4]; }, g.lama * 550); dekat(w, 4, id); if (K.S().hit) K.catat('gaul');
  }
  function bukaTindak(w) { const a = akrab(w); K.bilah.buka(w, [...Object.entries(GERAK).filter(([, g]) => !(g.besar && w.anak)).map(([id, g]) => ({ t: g.n, k: a < (g.min || 0) ? 'Perlu lebih akrab dulu' : g.k, mati: a < (g.min || 0), f: () => tindak(w, id) })), { t: 'Kembali', f: () => { obrol(w, 1); return true; } }]); }
  /* bertanya dan menjawab lewat gelembung; pilihan topiknya di bilah bawah */
  function ngobrol(w) {
    K.bilah.buka(w, [...TOPIK.map(([id, n, aku, jawab, gerak]) => ({ t: n, f: () => { K.ucap(typeof aku === 'function' ? aku() : aku, 2.6); w.kata = null; w.diam = 8; mainkan(K.P(), id === 'lucu' ? 'tawa' : 'angguk', 1.6); setTimeout(() => { if (!w.o.akar.parent) return; w.kata = [pilih(jawab(w, K.L())), 5]; if (gerak) mainkan(w.o, gerak, 2.4); }, 1500); dekat(w, 3, id); K.lewat(3); return true; } })), { t: 'Kembali', f: () => { obrol(w, 1); return true; } }]);
  }
  // ---------- permainan ----------
  /* suit Jawa tiga ronde. lawan(ronde, pilihanku) menjawab pilihan lawan, atau null bila ia pergi */
  async function mainSuit(nama, lawan, selesai) {
    let a = 0, b = 0, batal = false, ket = 'Pilih satu. Tiga ronde.';
    for (let r = 0; r < 3; r++) { const c = await new Promise(ok => { panel({ judul: `Suit dengan ${nama}`, sub: `Ronde ${r + 1} dari 3. Kamu ${a}, ${nama} ${b}`, html: `<p>${esc(ket)}</p>`, tutup: () => ok(null), tombol: SUIT.map((n, i) => ({ t: n, k: SK[i], f: () => { ok(i); return true; } })) }); }); if (c === null) { batal = true; break; }
      mainkan(K.P(), 'suit', 2); panel({ judul: `Suit dengan ${nama}`, sub: 'Satu, dua, tiga…', html: `<p>Kamu memilih <b>${SUIT[c]}</b>. Menunggu ${esc(nama)}…</p>`, tutup: () => { batal = true; } }); const [q] = await Promise.all([lawan(r, c), jeda(900)]); if (batal) break; if (q === null) { tutup(); return kabar(`${nama} berhenti bermain.`); }
      const h = menang(c, q); if (h > 0) { a++; bunyi.sukses(); } else if (h < 0) b++; ket = `${nama} memilih ${SUIT[q]}. ${h > 0 ? 'Kamu menang ronde ini!' : h < 0 ? `${nama} menang ronde ini.` : 'Seri.'}`; }
    if (batal) return selesai(0, true); panel({ judul: a > b ? 'Kamu menang!' : a < b ? `${nama} menang` : 'Seri', sub: `Kamu ${a}, ${nama} ${b}`, html: `<p>${esc(ket)}</p>`, tombol: [{ t: 'Selesai', utama: 1 }] }); selesai(Math.sign(a - b));
  }
  const suitWarga = w => { hadap(w, { jr: 1.3 }); w.diam = 60; mainSuit(w.nama, async () => { mainkan(w.o, 'suit', 2); return Math.random() * 3 | 0; }, (h, batal) => { w.diam = 2; if (batal) return; mainkan(w.o, h < 0 ? 'sorak' : 'tawa', 3); w.kata = [h > 0 ? 'Wah, kamu jago!' : h < 0 ? 'Yes, aku menang!' : 'Seri! Lagi kapan-kapan.', 4]; K.ubah({ senang: 6 + h * 3 }); dekat(w, 5, 'suit'); }); };
  function tebak(w, n = 0, benar = 0) { if (n === 3) { K.ubah({ senang: 4 + benar * 3 }); dekat(w, 5, 'tebak'); mainkan(w.o, benar > 1 ? 'tepuk' : 'tawa', 3); w.kata = [benar === 3 ? 'Pintar sekali kamu!' : 'Seru! Nanti main lagi.', 4]; return panel({ judul: 'Tebak-tebakan selesai', sub: `Benar ${benar} dari 3`, tombol: [{ t: 'Selesai', utama: 1 }] }); }
    const q = pilih(TEBAK), o = [...q[1]].sort(() => Math.random() - .5); w.diam = 30; panel({ judul: `Tebakan dari ${w.nama}`, sub: `Pertanyaan ${n + 1} dari 3`, html: `<p>${esc(q[0])}</p>`, tombol: o.map(x => ({ t: x, f: () => { const b = x === q[1][0]; if (b) bunyi.sukses(); kabar(b ? 'Benar!' : `Kurang tepat. Jawabannya ${q[1][0].toLowerCase()}.`, b ? 'baik' : ''); tebak(w, n + 1, benar + b); return true; } })) }); }
  function bukaMain(w) { const luar = K.A() === K.D(); K.bilah.buka(w, [{ t: 'Suit', k: 'Gajah, orang, semut. Tiga ronde', f: () => { suitWarga(w); return true; } }, { t: 'Tebak-tebakan', k: 'Tiga pertanyaan lucu', f: () => { tebak(w); return true; } }, luar && !w.tetap && { t: 'Oper bola', k: 'Bola dibawa ke dekatmu. Tendang, lalu ia mengoper balik', f: () => { bolaan = { w, sisa: 45, t: 0 }; K.bola(pos.x + 1.2, pos.z + 1.2); w.kata = ['Oper ke sini!', 3]; dekat(w, 5, 'bola'); } }, { t: 'Joget bersama', k: 'Goyang bareng', f: () => tindak(w, 'joget') }, { t: 'Kembali', f: () => { obrol(w, 1); return true; } }].filter(Boolean)); }
  // ---------- jalan bareng ----------
  const ikut = w => { if (teman) lepas(); w.ikut = 1; teman = { nama: w.nama, kerja: w.kerja, rupa: w.rupa, anak: w.anak, id: kunci(w), w }; w.id = teman.id; w.main = 0; w.kata = ['Ayo! Aku ikut.', 4]; kabar(`${w.nama} berjalan bersamamu. Ia juga ikut kalau kamu naik kendaraan ke desa lain.`, 'baik'); dekat(w, 4, 'jalan'); };
  function lepas() { if (teman?.w) { teman.w.ikut = 0; const s = K.simpul(teman.w); if (s) teman.w.dari = teman.w.ke = s; } teman = null; }
  function ikuti(w, dt) {
    if (w.kata) w.kata[1] -= dt; const o = w.o, k = K.kend(); o.akar.visible = true;
    if (bolaan?.w === w) return false;
    if (k) { const m = K.mobil(k); o.akar.visible = !m; w.x = pos.x - Math.sin(K.arah()) * .62; w.z = pos.z - Math.cos(K.arah()) * .62; o.akar.position.set(w.x, pos.y + .06, w.z); w.a = o.akar.rotation.y = K.arah(); o.pose = 'naik'; o.gerak(dt, 0); return true; }
    if (o.pose === 'naik') o.pose = 'jalan'; const dx = pos.x - w.x, dz = pos.z - w.z, d = Math.hypot(dx, dz); w.v = 0; if (d > 30) { w.x = pos.x + 1.2; w.z = pos.z + 1; } else if (d > 1.7 && !(w.kunci > waktu)) { w.v = Math.min(8, Math.max(1.6, (d - 1) * 2.4)); w.x += dx / d * w.v * dt; w.z += dz / d * w.v * dt; w.a = Math.atan2(dx, dz); }
    let da = (w.a - o.akar.rotation.y + Math.PI * 3) % (Math.PI * 2) - Math.PI; o.akar.rotation.y += da * Math.min(1, dt * 8); o.akar.position.set(w.x, 0, w.z); o.gerak(dt, w.v); return true;
  }
  // ---------- menyapa warga ----------
  function obrol(w, lagi) {
    if (w.kel) return K.keluarga().sapa(w);
    const L = K.L(), S = K.S(), b = L.budaya, bisa = K.bisaJual(), luar = K.A() === K.D(); K.sapaan(w, lagi); w.o.pose === 'jalan' && !w.kunci && (w.a = Math.atan2(pos.x - w.x, pos.z - w.z)); w.diam = 6;
    K.bilah.buka(w, [
      { t: 'Mengobrol', k: 'Tanya kabar, bercanda, memuji, curhat', utama: 1, f: () => { ngobrol(w); return true; } }, { t: 'Bersama', k: 'Jabat tangan, tos, rangkul, tepuk pundak, joget', f: () => { bukaTindak(w); return true; } }, { t: 'Main', k: luar && !w.tetap ? 'Suit, tebak-tebakan, oper bola' : 'Suit dan tebak-tebakan', f: () => { bukaMain(w); return true; } },
      luar && !w.tetap && (w.ikut ? { t: 'Sudahi jalan bareng', f: () => { lepas(); w.kata = ['Sampai ketemu lagi!', 4]; mainkan(w.o, 'dadah', 2.5); } } : { t: 'Ajak jalan bareng', k: 'Ikut ke mana pun, termasuk naik kendaraan', f: () => ikut(w) }), K.keluarga().tombol(w),
      bisa.length && { t: `Beri ${bisa[0]}`, k: 'Berbagi. Senang +12', h: `punya ${S.tas[bisa[0]]}`, f: () => { K.beri(bisa[0], -1); K.ubah({ senang: 12 }); w.kata = ['Terima kasih banyak!', 4]; mainkan(w.o, 'hormat', 2.5); dekat(w, 8, 'beri'); K.catat('berbagi'); } }, { t: 'Sampai jumpa', f: () => { mainkan(K.P(), 'dadah', 1.8); if (w.o.pose === 'jalan' || duduk(w)) mainkan(w.o, 'dadah', 2); } }].filter(Boolean));
  }
  // ---------- pemain sungguhan: ajak, lalu tunggu persetujuan ----------
  const AJAK = { jabat: 'berjabat tangan', tos: 'tos', rangkul: 'saling rangkul pundak', pundak: 'tepuk pundak', hormat: 'saling memberi hormat', joget: 'joget bersama', tawa: 'tertawa bersama', sorak: 'bersorak bersama', suit: 'main suit', kejar: 'main kejar-kejaran. Ia yang mengejar' };
  function ajak(q, id) { ajakanku = { i: q.i, id, h: waktu + 18 }; K.kirim(q.i, 'ajak', id); kabar(`Ajakan ${AJAK[id].split('.')[0]} dikirim ke ${q.nama}. Tunggu jawabannya.`); }
  function tombolPemain(q) { return [{ t: 'Lakukan bersama', k: 'Jabat tangan, tos, rangkul, joget. Ia harus setuju dulu', f: () => { K.bilah.buka(q, Object.entries(GERAK).filter(([, g]) => !g.warga).map(([id, g]) => ({ t: g.n, f: () => ajak(q, id) }))); return true; } }, { t: 'Main bersama', k: 'Suit atau kejar-kejaran', f: () => { K.bilah.buka(q, [{ t: 'Suit', f: () => ajak(q, 'suit') }, { t: 'Kejar-kejaran', mati: !!K.A().kabin, f: () => ajak(q, 'kejar') }]); return true; } }]; }
  function tanya(teks, ya, tidak) { elA?.remove(); elA = document.createElement('div'); elA.id = 'ajakan'; elA.setAttribute('role', 'alertdialog'); elA.innerHTML = `<p>${esc(teks)}</p><div><button class="ya">Terima</button><button>Tidak</button></div>`; document.body.append(elA); tA = waktu + 15; bunyi.klik(); const e = elA, h = () => { e.remove(); if (elA === e) elA = null; }; e.querySelector('.ya').onclick = () => { h(); ya(); }; e.querySelector('button:last-child').onclick = () => { h(); tidak?.(); }; }
  function mulai(q, id, sudut, maju) {
    if (id === 'suit') return suitPemain(q); if (id === 'kejar') { kejarO = { i: q.i, n: q.nama, aku: maju, sisa: 40 }; return kabar(maju ? `Kejar ${q.nama}! Sentuh dalam 40 detik.` : `Lari! ${q.nama} mengejarmu.`, 'baik'); }
    const g = GERAK[id], w = { x: q.tx ?? q.x, z: q.tz ?? q.z, a: q.ta ?? 0, o: q.o }; if (maju) hadap(w, g, g.samping ? sudut : undefined); else if (!K.dudukS() && !g.samping) K.arah(Math.atan2(w.x - pos.x, w.z - pos.z)); if (K.kend()) K.turun(); setTimeout(() => { akuMain(maju ? g : { ...g, p: g.w }, g.lama + .4); K.ubah({ senang: 8 }); }, maju ? 350 : 0);
  }
  function suitPemain(q) { const jw = {}; let bangun = null; suitO = { i: q.i, terima(r, c) { jw[r] = c; bangun?.(); } }; mainSuit(q.nama, async (r, c) => { K.kirim(q.i, 'suit', `${r}:${c}`); const h = Date.now() + 25000; while (jw[r] === undefined && Date.now() < h && pemain.has(q.i)) await Promise.race([jeda(1000), new Promise(ok => { bangun = ok; })]); return jw[r] ?? null; }, (h, batal) => { suitO = null; if (!batal) K.ubah({ senang: 8 }); }); }
  function pesan(s) {
    if (K.S().sembunyi.includes(s.i)) return; const q = pemain.get(s.i), [v, x] = s.v.split(':'); if (K.warga().pesan(s, tanya)) return;
    if (s.t === 'ajak' && AJAK[v] && q) return tanya(`${q.nama} mengajakmu ${AJAK[v]}.`, () => { const g = GERAK[v], a = ((K.yaw() * 57.3) % 360 + 360) % 360 | 0, p = pemain.get(s.i); if (!p) return kabar('Pemain itu sudah pergi.'); if (g?.samping && !K.dudukS()) K.arah(a / 57.3); K.kirim(s.i, 'terima', `${v}:${a}`); mulai(p, v, a / 57.3, false); }, () => K.kirim(s.i, 'tolak', v));
    if (s.t === 'ikut') { const [j, kode] = s.v.split(':'); if (K.bisaIkut(j)) tanya(`${s.dari} mengajakmu bepergian bersama. Ongkosmu ditanggung.`, () => K.ikutNaik(j, kode)); return; }
    const cocok = ajakanku && ajakanku.i === s.i && ajakanku.id === v && waktu < ajakanku.h;
    if (s.t === 'terima' && cocok && q) { ajakanku = null; mulai(q, v, x / 57.3, true); } else if (s.t === 'tolak' && cocok) { ajakanku = null; kabar(`${s.dari} belum mau sekarang.`); }
    else if (s.t === 'suit' && suitO?.i === s.i) { const [r, c] = s.v.split(':').map(Number); if (r >= 0 && r < 3 && c >= 0 && c < 3) suitO.terima(r, c); } else if (s.t === 'kena' && kejarO?.i === s.i && !kejarO.aku) { kejarO = null; kabar(`Kamu tertangkap ${s.dari}!`); }
  }
  function tik(dt) {
    waktu += dt; for (const a of aktif) if (waktu > a.hingga || (a.pose && a.o.pose !== a.pose)) { a.o.aksi = ''; if (a.pose && a.o.pose === a.pose) a.o.pose = a.lalu; a.habis = 1; } if (aktif.some(a => a.habis)) aktif = aktif.filter(a => !a.habis); if (elA && waktu > tA) { elA.remove(); elA = null; }
    if (kejarO) { const q = pemain.get(kejarO.i); kejarO.sisa -= dt; if (!q) { kejarO = null; kabar('Permainan berhenti karena pemain itu pergi.'); } else if (kejarO.aku && Math.hypot(q.x - pos.x, q.z - pos.z) < 1.5 && kejarO.sisa < 37) { K.kirim(kejarO.i, 'kena'); kabar(`Kena! Kamu menangkap ${kejarO.n}.`, 'baik'); bunyi.sukses(); K.ubah({ senang: 12 }); kejarO = null; } else if (kejarO.sisa <= (kejarO.aku ? 0 : -1.5)) { kabar(kejarO.aku ? `Waktu habis. ${kejarO.n} lolos.` : 'Kamu lolos!', kejarO.aku ? '' : 'baik'); if (!kejarO.aku) K.ubah({ senang: 12 }); kejarO = null; } }
    if (bolaan) { bolaan.sisa -= dt; if (bolaan.sisa < 0 || K.A() !== K.D() || !bolaan.w.o.akar.parent) bolaan = null; }
  }
  /* warga yang sedang bermain oper bola: kejar bola lalu tendang ke arah pemain */
  function operan(w, dt) { if (bolaan?.w !== w) return false; const b = K.bola(), dx = b.x - w.x, dz = b.z - w.z, d = Math.hypot(dx, dz); bolaan.t -= dt; w.v = 0; w.diam = 1; if (Math.hypot(b.x - pos.x, b.z - pos.z) > 2.4 && d > .7) { w.v = 3.6; w.a = Math.atan2(dx, dz); w.x += dx / d * 3.6 * dt; w.z += dz / d * 3.6 * dt; } else if (d > 4) w.a = Math.atan2(dx, dz); if (d < .95 && bolaan.t < 0) { bolaan.t = 1.5; const e = Math.hypot(pos.x - b.x, pos.z - b.z) || 1; K.tendang((pos.x - b.x) / e * Math.min(9, 3 + e), (pos.z - b.z) / e * Math.min(9, 3 + e)); bunyi.tendang(); w.kata = [pilih(['Terima!', 'Oper!', 'Nih!']), 1.6]; } return true; }
  return { akrab, bukaTindak, bawa(d, w) { if (teman) lepas(); w.ikut = 1; w.id = d.id; w.main = 0; teman = { ...d, w }; }, obrol, tik, pesan, tombolPemain, ikuti, operan, mainkan, diri: (id, t = 3) => { if (K.kend()) K.turun(); mainkan(K.P(), id, t); }, get teman() { return teman; }, set temanW(w) { if (teman) teman.w = w; }, lepas, lupa() { aktif = []; elA?.remove(); elA = null; kejarO = suitO = bolaan = null; } };
}
