/* Yonetici sayfasindan yapilan degisiklikleri siteye uygular (veri/icerik.json). Dosya yoksa site aynen kalir. */
(function () {
  var SABIT = { e1: 'info@nscstr.com', e2: 'abdullah.baydogan@nscstr.com', t1: '201206403742', t2: '905424177714', wa: '201206403742' };
  var ana = typeof translations !== 'undefined';
  if (ana) window.NS = { translations: translations, PAGE_DICT: PAGE_DICT, CERTS: CERTS, CERT_GRUP: CERT_GRUP };
  if (/[?&]admin=1/.test(location.search)) return;
  var rakam = function (s) { return String(s || '').replace(/\D/g, ''); };

  function iletisim(c) {
    document.querySelectorAll('a[href^="mailto:"],a[href^="tel:"],a[href*="wa.me/"]').forEach(function (a) {
      var h = a.getAttribute('href'), k;
      if (h.indexOf('mailto:') === 0) {
        k = ['e1', 'e2'].filter(function (x) { return h.slice(7).split('?')[0] === SABIT[x]; })[0];
        if (!k || !c[k]) return;
        a.setAttribute('href', h.replace(SABIT[k], c[k]));
        if (a.textContent.indexOf(SABIT[k]) >= 0) yaz(a, function (t) { return t.indexOf(SABIT[k]) >= 0 ? t.replace(SABIT[k], c[k]) : t; }, c[k]);
      } else if (h.indexOf('tel:') === 0) {
        k = ['t1', 't2'].filter(function (x) { return rakam(h) === SABIT[x]; })[0];
        if (!k || !c[k]) return;
        a.setAttribute('href', 'tel:+' + rakam(c[k]));
        yaz(a, function (t) { return rakam(t) === SABIT[k] ? c[k] : t; });
      } else if (c.wa) {
        a.setAttribute('href', h.replace('wa.me/' + SABIT.wa, 'wa.me/' + rakam(c.wa)));
        yaz(a, function (t) { return rakam(t) === SABIT.wa ? c.wa : t; });
      }
    });
  }
  /* yalniz yazi dugumlerini degistirir; simgeler yerinde kalir */
  function yaz(a, f, butun) {
    var w = document.createTreeWalker(a, NodeFilter.SHOW_TEXT), n, degisti = false;
    while ((n = w.nextNode())) { var y = f(n.textContent); if (y !== n.textContent) { n.textContent = y; degisti = true; } }
    if (!degisti && butun && !a.querySelector('i,svg,img')) a.textContent = butun;
  }

  function yazilar(d) {
    ['tr', 'en', 'ar'].forEach(function (l) { Object.assign(translations[l], (d.yazi || {})[l] || {}); });
    Object.keys(d.sayfa || {}).forEach(function (k) {
      if (PAGE_DICT[k]) Object.assign(PAGE_DICT[k], d.sayfa[k]);
    });
  }

  function referanslar(d) {
    var izgara = document.querySelector('#referanslar .grid'); if (!izgara) return;
    var ornek = izgara.firstElementChild && izgara.firstElementChild.cloneNode(true);
    Array.prototype.slice.call(izgara.children).forEach(function (kart) {
      var s = kart.querySelectorAll('span')[0];
      if (s && (d.refSil || []).indexOf(s.textContent.trim()) >= 0) kart.remove();
    });
    (d.refEk || []).forEach(function (r) {
      if (!ornek) return;
      var kart = ornek.cloneNode(true), s = kart.querySelectorAll('span');
      s[0].textContent = r.ad; if (s[1]) s[1].textContent = r.alt || '';
      izgara.appendChild(kart);
    });
  }

  function sertifikalar(d) {
    var sil = d.sertSil || [];
    for (var i = CERTS.length - 1; i >= 0; i--) if (sil.indexOf(CERTS[i][3][0][0]) >= 0) CERTS.splice(i, 1);
    (d.sertEk || []).forEach(function (s) {
      var g = Number(s.grup) || 0, yer = 0;
      CERTS.forEach(function (c, j) { if (c[4] <= g) yer = j + 1; });
      window.CERT_URL[s.id] = s.resim;
      CERTS.splice(yer, 0, [s.ad, Number(s.saat) || 0, s.yil || '', [[s.id, '']], g]);
    });
    certSec.length = 0; CERTS.forEach(function () { certSec.push(0); });
  }

  fetch('veri/icerik.json', { cache: 'no-cache' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      if (!d) return;
      if (ana) { yazilar(d); referanslar(d); sertifikalar(d); setLanguage(window._lang || 'tr'); }
      iletisim(d.iletisim || {});
      if (!ana) document.addEventListener('click', function () { setTimeout(function () { iletisim(d.iletisim || {}); }, 0); });
    })
    .catch(function () {});
})();
