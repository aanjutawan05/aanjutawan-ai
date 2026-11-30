// Aanjutawan Ai - skrip bersama halaman publik
(() => {
  const rupiah = n => 'Rp' + Number(n || 0).toLocaleString('id-ID');
  const $ = s => document.querySelector(s);
  const y = $('#year'); if (y) y.textContent = new Date().getFullYear();
  window.AJ = { rupiah, config: null, user: null };
  const waLink = (n, text) => 'https://wa.me/' + String(n).replace(/\D/g, '').replace(/^0/, '62') + (text ? '?text=' + encodeURIComponent(text) : '');
  const ready = Promise.all([
    fetch('/api/config').then(r => r.json()).catch(() => ({})),
    fetch('/api/me').then(r => r.json()).catch(() => ({})),
  ]).then(([cfg, me]) => {
    AJ.config = cfg; AJ.user = me.user || null;
    if ($('#price') && cfg.price) $('#price').textContent = rupiah(cfg.price);
    if ($('#strike') && cfg.priceStrike > cfg.price) { $('#strike').textContent = rupiah(cfg.priceStrike); $('#strike').hidden = false; }
    document.querySelectorAll('[data-auth]').forEach(el => { el.hidden = (el.dataset.auth === 'in') !== !!AJ.user; });
    if (AJ.user && $('#buyBtn')) { $('#buyBtn').href = AJ.user.paid ? '/studio' : '/akun'; if (AJ.user.paid) $('#buyBtn').textContent = 'Buka studio'; }
    const list = $('#contactList');
    if (list && !list.dataset.ssr) {
      if (cfg.contactWa) { const li = document.createElement('li'), a = document.createElement('a'); a.href = waLink(cfg.contactWa); a.rel = 'noopener'; a.textContent = 'WhatsApp ' + cfg.contactWa; li.append(a); list.prepend(li); }
      if (cfg.contactEmail) { const li = document.createElement('li'), a = document.createElement('a'); a.href = 'mailto:' + cfg.contactEmail; a.textContent = cfg.contactEmail; li.append(a); list.prepend(li); }
    }
    const fc = $('#faqContact'); if (fc && (cfg.contactWa || cfg.contactEmail)) fc.textContent = 'Hubungi kami lewat ' + [cfg.contactWa && ('WhatsApp ' + cfg.contactWa), cfg.contactEmail].filter(Boolean).join(' atau ') + '.';
    return AJ;
  });
  AJ.ready = ready;
  AJ.post = async (url, body) => { const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) }); let j = {}; try { j = await r.json(); } catch (e) {} if (!r.ok) throw new Error(j.error || 'Terjadi kesalahan. Coba lagi.'); return j; };
  AJ.waLink = waLink;
})();
