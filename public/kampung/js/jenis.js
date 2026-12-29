// Jenis tempat nyata dan padanannya di dalam game. Dipakai browser dan server.
// [ruang dalam yang dipakai, sebutan umum, batas banyaknya di satu desa]
export const JENIS_T = {
  masjid: ['ibadah', 'Masjid', 2], musholla: ['ibadah', 'Musholla', 2], gereja: ['ibadah', 'Gereja', 2], pura: ['ibadah', 'Pura', 2], vihara: ['ibadah', 'Vihara', 1],
  sekolah: ['sekolah', 'Sekolah', 3], tk: ['sekolah', 'Taman kanak-kanak', 1], klinik: ['puskesmas', 'Klinik', 2], apotek: ['puskesmas', 'Apotek', 1],
  minimarket: ['toko', 'Minimarket', 2], toko: ['toko', 'Toko', 3], olshop: ['toko', 'Olshop', 2], salon: ['toko', 'Salon', 1], laundry: ['toko', 'Laundry', 1],
  kafe: ['warung', 'Kafe', 2], restoran: ['warung', 'Rumah makan', 2], warung: ['warung', 'Warung', 2],
  bengkel: ['dealer', 'Bengkel', 2], spbu: ['terminal', 'SPBU', 1], terminal: ['terminal', 'Terminal', 1], bank: ['balai', 'Bank', 2], kantor: ['balai', 'Kantor', 2],
  hotel: ['hotel', 'Penginapan', 2], perumahan: ['', 'Perumahan', 1], pasar: ['pasar', 'Pasar', 1], wisata: ['', 'Tempat wisata', 1], museum: ['museum', 'Museum', 1],
};
// nama orang Indonesia untuk usahanya biasanya sudah menyebut jenisnya
const NAMA = [[/\b(musholl?a|mushala|langgar|surau|mus[ao]la)\b/, 'musholla'], [/\b(mas?jid|mesjid|islamic center)\b/, 'masjid'], [/\b(gereja|gbi|gki|gkp|gpib|hkbp|gmim|gmit|katedral|kapel|paroki)\b/, 'gereja'], [/\bpura\b/, 'pura'], [/\b(vihara|wihara|kelenteng|klenteng)\b/, 'vihara'],
  [/\b(tk|paud|ra|kelompok bermain|taman kanak)\b/, 'tk'], [/\b(sd(n|s|it|k)?|smp(n|s|it|k)?|sma(n|s|it|k)?|smk(n|s)?|slb|mi|min|mis|mtsn?|man|sekolah|universitas|univ|fakultas|institut|kampus|pesantren|ponpes|dayah|madrasah|politeknik|akademi|perpustakaan|taman baca)\b/, 'sekolah'],
  [/\b(apotek|apotik)\b/, 'apotek'], [/\b(klinik|puskesmas|pustu|posyandu|rs|rsud|rsia|rumah sakit|bidan|dokter|praktek)\b/, 'klinik'],
  [/\b(olshop|online ?shop|olstore)\b/, 'olshop'], [/\b(indomaret|alfamart|alfamidi|minimarket|mini market|swalayan|supermarket|mart)\b/, 'minimarket'], [/\b(salon|barber ?shop|barber|pangkas|potong rambut)\b/, 'salon'], [/\b(laundry|londri|penatu)\b/, 'laundry'],
  [/\b(bengkel|ban|servis motor|service motor|cuci motor|cuci mobil|dealer|ahass|motor)\b/, 'bengkel'], [/\b(spbu|pertamina|pom bensin|pertashop|shell)\b/, 'spbu'],
  [/\b(kafe|cafe|kopi|coffee|kedai)\b/, 'kafe'], [/\b(rumah makan|rm|restoran|resto|restaurant|masakan|ayam|bakso|sate|soto|seafood|pecel|bebek|mie|padang)\b/, 'restoran'], [/\b(warung|warteg|angkringan|warmindo|burjo)\b/, 'warung'],
  [/\b(bank|bri|bni|bca|mandiri|atm|koperasi|pegadaian|bprs?)\b/, 'bank'], [/\b(hotel|losmen|penginapan|homestay|villa|vila|wisma|guest ?house|kos|kost|resort)\b/, 'hotel'], [/\b(perumahan|perum|residence|residen|regency|griya|cluster|apartemen|puri|graha)\b/, 'perumahan'],
  [/\b(pasar)\b/, 'pasar'], [/\b(terminal|stasiun(?! (tv|tvri|rri|radio|televisi|pengisian|pompa|meteorologi|geofisika|klimatologi))|halte)\b/, 'terminal'], [/\b(museum|galeri|gallery)\b/, 'museum'], [/\b(wisata|taman|curug|air terjun|candi|kebun binatang|kolam renang|waterpark)\b/, 'wisata'], [/\b(kantor|balai|polsek|polres|koramil|kelurahan|kecamatan|dinas|pos)\b/, 'kantor'], [/\b(toko|butik|distro|grosir|store|shop|konter|cell|fotokopi)\b/, 'toko']];
const PETA_OSM = [[/^(school|college|university|library)$/, 'sekolah'], [/^kindergarten$/, 'tk'], [/^(hospital|clinic|doctors|dentist)$/, 'klinik'], [/^pharmacy$/, 'apotek'], [/^(convenience|supermarket)$/, 'minimarket'], [/^(hairdresser|beauty)$/, 'salon'], [/^(laundry|dry_cleaning)$/, 'laundry'], [/^(cafe|coffee)$/, 'kafe'], [/^(restaurant|fast_food|food_court)$/, 'restoran'], [/^(motorcycle_repair|car_repair|motorcycle|car|tyres|car_wash)$/, 'bengkel'], [/^fuel$/, 'spbu'], [/^(bus_station|station|taxi)$/, 'terminal'], [/^(bank|atm|bureau_de_change)$/, 'bank'], [/^(hotel|guest_house|motel|hostel|homestay|chalet|apartment)$/, 'hotel'], [/^marketplace$/, 'pasar'], [/^(museum|gallery)$/, 'museum'], [/^(attraction|theme_park|zoo|viewpoint|park|water_park)$/, 'wisata'], [/^(townhall|government|police|post_office|community_centre|courthouse|fire_station)$/, 'kantor'], [/^residential$/, 'perumahan']];
const rapi = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
export const jenisNama = n => { const s = rapi(n); return (NAMA.find(([r]) => r.test(s)) || [0, ''])[1]; };
/* golongan dan jenis dari OpenStreetMap; agama menentukan bentuk rumah ibadah */
export function jenisOsm(gol, tipe, agama, nama) {
  if (/place_of_worship|mosque|church|temple|cathedral|chapel/.test(tipe)) { const a = agama || { mosque: 'muslim', church: 'christian', cathedral: 'christian', chapel: 'christian' }[tipe], n = jenisNama(nama); return ['masjid', 'musholla', 'gereja', 'pura', 'vihara'].includes(n) ? n : { christian: 'gereja', hindu: 'pura', buddhist: 'vihara', taoist: 'vihara', confucian: 'vihara' }[a] || 'masjid'; }
  const j = (PETA_OSM.find(([r]) => r.test(tipe)) || [0, ''])[1], n = jenisNama(nama); if (j === 'restoran' && ['warung', 'kafe'].includes(n)) return n; if (j) return j; if (n) return n; return gol === 'shop' ? 'toko' : gol === 'office' ? 'kantor' : gol === 'tourism' ? 'wisata' : '';
}
/* jenis yang disimpan versi lama, atau pilihan pengelola, disempurnakan dari namanya */
export const jenisTempat = (nama, j = '') => { const n = jenisNama(nama); if (j && JENIS_T[j] && !['toko', 'warung', 'sekolah'].includes(j)) return j; if (n && (!j || j === 'ibadah' || JENIS_T[n][0] === j || (['toko', 'warung'].includes(j) && ['toko', 'warung', 'dealer', 'terminal'].includes(JENIS_T[n][0])))) return n; return { ibadah: 'masjid', puskesmas: 'klinik', balai: 'kantor', dealer: 'bengkel' }[j] || (JENIS_T[j] ? j : n || 'perumahan'); };
