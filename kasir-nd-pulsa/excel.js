// Pembuat berkas .xlsx satu lembar tanpa pustaka tambahan: beberapa XML di dalam zip.
import zlib from 'node:zlib';

const x = s => String(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const kolom = i => (i >= 26 ? kolom(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + i % 26);

function zip(berkas) {
  const isi = [], daftar = []; let posisi = 0;
  for (const [nama, teks] of berkas) {
    const n = Buffer.from(nama), mentah = Buffer.from(teks), padat = zlib.deflateRawSync(mentah), k = Buffer.alloc(26);
    k.writeUInt16LE(20, 0); k.writeUInt16LE(0x800, 2); k.writeUInt16LE(8, 4); k.writeUInt16LE(0x21, 8); // versi, nama UTF-8, deflate, tanggal 1980-01-01
    k.writeUInt32LE(zlib.crc32(mentah), 10); k.writeUInt32LE(padat.length, 14); k.writeUInt32LE(mentah.length, 18); k.writeUInt16LE(n.length, 22);
    const akhir = Buffer.alloc(14); akhir.writeUInt32LE(posisi, 10); const lokal = Buffer.concat([Buffer.from('PK\x03\x04'), k, n, padat]);
    isi.push(lokal); daftar.push(Buffer.concat([Buffer.from('PK\x01\x02\x14\x00', 'latin1'), k, akhir, n])); posisi += lokal.length;
  }
  const d = Buffer.concat(daftar), e = Buffer.alloc(18); e.writeUInt16LE(berkas.length, 4); e.writeUInt16LE(berkas.length, 6); e.writeUInt32LE(d.length, 8); e.writeUInt32LE(posisi, 12);
  return Buffer.concat([...isi, d, Buffer.from('PK\x05\x06'), e]);
}

// kepala: [[judul, lebar], ...]. Teks disimpan sebagai teks supaya angka 0 di depan nomor tidak hilang; tipe number tetap angka.
export function excel(lembar, kepala, baris) {
  const sel = (v, k, b, gaya) => typeof v === 'number' ? `<c r="${kolom(k)}${b}" s="3"><v>${v}</v></c>` : `<c r="${kolom(k)}${b}" s="${gaya}" t="inlineStr"><is><t xml:space="preserve">${x(v ?? '')}</t></is></c>`;
  const semua = [kepala.map(k => k[0]), ...baris], ujung = `${kolom(kepala.length - 1)}${semua.length}`, ns = 'http://schemas.openxmlformats.org/', awal = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  return zip([
    ['[Content_Types].xml', `${awal}<Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`],
    ['_rels/.rels', `${awal}<Relationships xmlns="${ns}package/2006/relationships"><Relationship Id="rId1" Type="${ns}officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${awal}<workbook xmlns="${ns}spreadsheetml/2006/main" xmlns:r="${ns}officeDocument/2006/relationships"><sheets><sheet name="${x(lembar)}" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${awal}<Relationships xmlns="${ns}package/2006/relationships"><Relationship Id="rId1" Type="${ns}officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${ns}officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    // gaya: 1 kepala, 2 teks, 3 angka ribuan
    ['xl/styles.xml', `${awal}<styleSheet xmlns="${ns}spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF087F34"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf xfId="0"/><xf xfId="0" fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf xfId="0" numFmtId="49" applyNumberFormat="1"/><xf xfId="0" numFmtId="3" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ['xl/worksheets/sheet1.xml', `${awal}<worksheet xmlns="${ns}spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${kepala.map((k, i) => `<col min="${i + 1}" max="${i + 1}" width="${k[1]}" customWidth="1"/>`).join('')}</cols><sheetData>${semua.map((r, i) => `<row r="${i + 1}">${r.map((v, k) => sel(v, k, i + 1, i ? 2 : 1)).join('')}</row>`).join('')}</sheetData><autoFilter ref="A1:${ujung}"/></worksheet>`],
  ]);
}
