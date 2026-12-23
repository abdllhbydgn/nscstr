(function () {
  var $ = function (s) { return document.querySelector(s); };
  var el = function (t, o, c) { var e = document.createElement(t); Object.assign(e, o || {}); (c || []).forEach(function (x) { e.appendChild(x); }); return e; };
  var D = {}, NS, REF = [], sekme = 'yazi', kirli = false, DILLER = [['tr', 'Türkçe'], ['en', 'İngilizce'], ['ar', 'Arapça']];
  var durum = function (m) { $('#durum').textContent = m; };
  var degisti = function () { kirli = true; $('#kaydet').disabled = false; durum('Kaydedilmemiş değişiklik var'); };
  window.addEventListener('beforeunload', function (e) { if (kirli) e.preventDefault(); });

  function gonder(veri) {
    var f = veri instanceof FormData ? veri : new FormData();
    if (!(veri instanceof FormData)) Object.keys(veri).forEach(function (k) { f.append(k, veri[k]); });
    f.append('csrf', CSRF);
    return fetch('index.php', { method: 'POST', body: f, credentials: 'same-origin' }).then(function (r) {
      return r.json().then(function (j) { if (!r.ok) throw new Error(j.hata || 'Hata'); return j; });
    });
  }

  function yaziSatiri(anahtar, ilk, kendi) {
    var kutular = DILLER.map(function (d) {
      var l = d[0], a = el('textarea', { value: kendi(l) !== undefined ? kendi(l) : ilk[l], dir: l === 'ar' ? 'rtl' : 'ltr' });
      a.addEventListener('input', function () { anahtar(l, a.value.trim() && a.value !== ilk[l] ? a.value : undefined); degisti(); });
      return el('label', { textContent: d[1] }, [a]);
    });
    return el('div', { className: 'kart uc' }, kutular);
  }
  function yazilar(alan) {
    var ara = el('input', { placeholder: 'Değiştirmek istediğiniz yazıyı arayın…' }), liste = el('div');
    var hepsi = [];
    Object.keys(NS.translations.tr).forEach(function (k) {
      var ilk = { tr: NS.translations.tr[k], en: NS.translations.en[k] || '', ar: NS.translations.ar[k] || '' };
      hepsi.push({ ilk: ilk, kendi: function (l) { return ((D.yazi || {})[l] || {})[k]; }, yaz: function (l, v) {
        D.yazi = D.yazi || {}; D.yazi[l] = D.yazi[l] || {}; if (v === undefined) delete D.yazi[l][k]; else D.yazi[l][k] = v; } });
    });
    Object.keys(NS.PAGE_DICT).forEach(function (k) {
      var ilk = { tr: k, en: NS.PAGE_DICT[k].en || '', ar: NS.PAGE_DICT[k].ar || '' };
      hepsi.push({ ilk: ilk, kendi: function (l) { return ((D.sayfa || {})[k] || {})[l]; }, yaz: function (l, v) {
        D.sayfa = D.sayfa || {}; D.sayfa[k] = D.sayfa[k] || {}; if (v === undefined) delete D.sayfa[k][l]; else D.sayfa[k][l] = v;
        if (!Object.keys(D.sayfa[k]).length) delete D.sayfa[k]; } });
    });
    function ciz() {
      var q = ara.value.trim().toLocaleLowerCase('tr'), bulunan = hepsi.filter(function (s) {
        return !q || DILLER.some(function (d) { return String(s.kendi(d[0]) || s.ilk[d[0]]).toLocaleLowerCase('tr').indexOf(q) >= 0; });
      });
      liste.textContent = '';
      bulunan.slice(0, 40).forEach(function (s) { liste.appendChild(yaziSatiri(s.yaz, s.ilk, s.kendi)); });
      if (bulunan.length > 40) liste.appendChild(el('p', { textContent: bulunan.length + ' yazıdan ilk 40 tanesi gösteriliyor. Aramayla daraltın.' }));
    }
    ara.addEventListener('input', ciz); alan.append(ara, el('p'), liste); ciz();
  }

  function iletisim(alan) {
    var kart = el('div', { className: 'kart iki' });
    [['e1', 'Birinci e-posta', 'info@nscstr.com'], ['e2', 'İkinci e-posta', 'abdullah.baydogan@nscstr.com'], ['t1', 'Mısır telefonu', '+20 120 640 37 42'],
     ['t2', 'Türkiye telefonu', '+90 542 417 77 14'], ['wa', 'WhatsApp numarası', '+20 120 640 37 42']].forEach(function (a) {
      var i = el('input', { value: (D.iletisim || {})[a[0]] || a[2], dir: 'ltr' });
      i.addEventListener('input', function () {
        var v = i.value.trim(), uygun = a[0][0] === 'e' ? /^[^@\s<>"]+@[^@\s<>"]+\.[a-z]{2,}$/i.test(v) : /^\+?[\d ()-]{8,}$/.test(v);
        D.iletisim = D.iletisim || {}; if (uygun && v !== a[2]) D.iletisim[a[0]] = v; else delete D.iletisim[a[0]];
        i.style.borderColor = uygun ? '' : '#b91c1c'; degisti();
      });
      kart.appendChild(el('label', { textContent: a[1] }, [i]));
    });
    alan.append(kart, el('p', { textContent: 'Adresleri “Yazılar” bölümünden “Madinaty” ya da “Güneşli” diye arayıp değiştirebilirsiniz. Teklif formunun gittiği e-posta bundan etkilenmez.' }));
  }

  function satir(ad, silik, dugme, tikla) {
    var b = el('button', { textContent: dugme }); b.onclick = tikla;
    return el('div', { className: 'kart sira' + (silik ? ' silik' : '') }, [el('span', { textContent: ad }), b]);
  }
  function liste(alan, ilkler, silAnahtar, ekAnahtar, adOf) {
    var sil = D[silAnahtar] = D[silAnahtar] || [], ek = D[ekAnahtar] = D[ekAnahtar] || [];
    ek.forEach(function (x, n) { alan.appendChild(satir(x.ad + ' (sizin eklediğiniz)', false, 'Kaldır', function () { ek.splice(n, 1); degisti(); ciz(); })); });
    ilkler.forEach(function (x) {
      var id = x.id, yok = sil.indexOf(id) >= 0;
      alan.appendChild(satir(adOf(x), yok, yok ? 'Geri al' : 'Sil', function () { if (yok) sil.splice(sil.indexOf(id), 1); else sil.push(id); degisti(); ciz(); }));
    });
  }

  function kucult(dosya) {
    return createImageBitmap(dosya).then(function (b) {
      var o = Math.min(1, 1800 / Math.max(b.width, b.height)), c = el('canvas', { width: Math.round(b.width * o), height: Math.round(b.height * o) }), x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height);
      return new Promise(function (r) { c.toBlob(r, 'image/jpeg', 0.85); });
    });
  }
  function sert(alan) {
    var ad = el('input'), saat = el('input', { type: 'number', min: 0 }), yil = el('input', { maxLength: 4 }), dosya = el('input', { type: 'file', accept: 'image/*' });
    var grup = el('select', {}, NS.CERT_GRUP.map(function (g, n) { return el('option', { value: n, textContent: g }); }));
    var ekle = el('button', { textContent: 'Sertifikayı ekle' });
    ekle.onclick = function () {
      if (!ad.value.trim() || !dosya.files[0]) return durum('Ad ve resim gerekli');
      ekle.disabled = true; durum('Resim yükleniyor…');
      kucult(dosya.files[0]).then(function (b) { var f = new FormData(); f.append('is', 'resim'); f.append('resim', b, 'a.jpg'); return gonder(f); }).then(function (j) {
        D.sertEk = D.sertEk || []; D.sertEk.push({ id: 'ek' + Date.now(), ad: ad.value.trim(), saat: Number(saat.value) || 0, yil: yil.value.trim(), grup: Number(grup.value), resim: j.yol });
        degisti(); ciz();
      }).catch(function (e) { ekle.disabled = false; durum(e.message || 'Resim okunamadı'); });
    };
    alan.append(el('div', { className: 'kart iki' }, [el('label', { textContent: 'Sertifika adı' }, [ad]), el('label', { textContent: 'Bölüm' }, [grup]),
      el('label', { textContent: 'Saat (isteğe bağlı)' }, [saat]), el('label', { textContent: 'Yıl' }, [yil]), el('label', { textContent: 'Resim (kimlik numarasını kapatın)' }, [dosya]), ekle]));
    liste(alan, NS.CERTS.map(function (c) { return { id: c[3][0][0], ad: c[0] }; }), 'sertSil', 'sertEk', function (x) { return x.ad; });
  }
  function ref(alan) {
    var ad = el('input'), alt = el('input'), ekle = el('button', { textContent: 'Referans ekle' });
    ekle.onclick = function () { if (!ad.value.trim()) return durum('Firma adı gerekli'); D.refEk = D.refEk || []; D.refEk.push({ ad: ad.value.trim(), alt: alt.value.trim() }); degisti(); ciz(); };
    alan.append(el('div', { className: 'kart iki' }, [el('label', { textContent: 'Firma adı' }, [ad]), el('label', { textContent: 'Alt yazı (ör. Tekstil)' }, [alt]), ekle]));
    liste(alan, REF, 'refSil', 'refEk', function (x) { return x.id; });
  }

  function ciz() { var a = $('#alan'), y = window.scrollY; a.textContent = ''; ({ yazi: yazilar, iletisim: iletisim, sert: sert, ref: ref })[sekme](a); window.scrollTo(0, y); }
  document.querySelectorAll('nav button').forEach(function (b) { b.onclick = function () {
    sekme = b.dataset.s; document.querySelectorAll('nav button').forEach(function (x) { x.classList.toggle('on', x === b); }); ciz(); window.scrollTo(0, 0); }; });
  $('#kaydet').onclick = function () {
    $('#kaydet').disabled = true; durum('Kaydediliyor…');
    gonder({ is: 'kaydet', veri: JSON.stringify(D) }).then(function () { kirli = false; durum('Kaydedildi. Sitede yayında.'); })
      .catch(function (e) { $('#kaydet').disabled = false; durum('Kaydedilemedi: ' + e.message); });
  };
  $('#cik').onclick = function () { gonder({ is: 'cik' }).then(function () { kirli = false; location.reload(); }); };

  /* sunucu bos nesneyi [] diye yazar; [] icine eklenen ad kaydedilmez */
  function duzelt(d) {
    var nesne = function (x) { return x && !Array.isArray(x) ? x : {}; };
    d = nesne(d);
    ['yazi', 'sayfa', 'iletisim'].forEach(function (k) { d[k] = nesne(d[k]); });
    Object.keys(d.yazi).forEach(function (k) { d.yazi[k] = nesne(d.yazi[k]); });
    Object.keys(d.sayfa).forEach(function (k) { d.sayfa[k] = nesne(d.sayfa[k]); });
    return d;
  }
  var cerceve = $('#site');
  cerceve.onload = function () {
    var w = cerceve.contentWindow;
    if (!w.NS) return setTimeout(cerceve.onload, 300);
    NS = w.NS;
    REF = Array.prototype.map.call(w.document.querySelectorAll('#referanslar .grid > div'), function (k) { return { id: k.querySelector('span').textContent.trim() }; });
    fetch('../veri/icerik.json', { cache: 'no-store' }).then(function (r) {
      if (r.status === 404) return {};
      if (!r.ok) throw new Error(); return r.json();
    }).then(function (d) { D = d || {}; D = duzelt(D); cerceve.remove(); ciz(); })
      .catch(function () { $('#alan').textContent = 'Kayıtlı değişiklikler okunamadı. Sayfayı yenileyin.'; });
  };
  cerceve.src = '../index.html?admin=1';
})();
