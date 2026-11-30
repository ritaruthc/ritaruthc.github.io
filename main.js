// Menu HP, tahun di footer, dan filter proyek.
(function () {
  // ---- menu HP ----
  var btn = document.querySelector('.nav-toggle');
  var menu = document.getElementById('menu');
  if (btn && menu) {
    var closeMenu = function () {
      menu.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
    };
    btn.addEventListener('click', function () {
      var open = menu.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
    });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) closeMenu();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('open')) {
        closeMenu();
        btn.focus();
      }
    });
  }

  // ---- tahun di footer ----
  var y = document.getElementById('y');
  if (y) y.textContent = new Date().getFullYear();

  // ---- filter dan pencarian proyek (hanya di proyek.html) ----
  var grid = document.querySelector('[data-project-grid]');
  if (grid) {
    var tiles = Array.prototype.slice.call(grid.querySelectorAll('[data-cat]'));
    var chips = Array.prototype.slice.call(document.querySelectorAll('[data-filter]'));
    var search = document.getElementById('cari-proyek');
    var count = document.getElementById('jumlah-proyek');
    var empty = document.getElementById('proyek-kosong');
    var current = 'semua';

    var apply = function () {
      var q = search ? search.value.trim().toLowerCase() : '';
      var shown = 0;
      tiles.forEach(function (t) {
        var okCat = current === 'semua' || t.getAttribute('data-cat') === current;
        var okText = !q || (t.getAttribute('data-text') || '').indexOf(q) !== -1;
        var show = okCat && okText;
        t.hidden = !show;
        if (show) shown++;
      });
      if (count) count.textContent = 'Menampilkan ' + shown + ' dari ' + tiles.length + ' proyek';
      if (empty) empty.hidden = shown !== 0;
    };

    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        current = c.getAttribute('data-filter');
        chips.forEach(function (o) { o.setAttribute('aria-pressed', String(o === c)); });
        apply();
      });
    });
    if (search) search.addEventListener('input', apply);

    // proyek.html?kategori=dashboard langsung membuka kategori itu
    var m = /[?&]kategori=([^&#]+)/.exec(window.location.search);
    if (m) {
      var key = decodeURIComponent(m[1]);
      chips.forEach(function (c) {
        if (c.getAttribute('data-filter') === key) {
          current = key;
          chips.forEach(function (o) { o.setAttribute('aria-pressed', String(o === c)); });
        }
      });
    }
    apply();
  }
})();

// ---- lightbox gambar (sertifikat dan foto) ----
// Pakai: <a href="gambar-besar.jpg" data-lightbox data-caption="Keterangan"><img ...></a>
// Fungsi: buildLightbox, openLightbox, closeLightbox, sizeLightboxImage, trapFocus (semua di dalam IIFE ini).
(function () {
  var triggers = document.querySelectorAll('[data-lightbox]');
  if (!triggers.length) return;

  var root = document.documentElement;
  var overlay, figImg, figCap, fullLink, closeBtn;
  var lastFocus = null;

  function buildLightbox() {
    overlay = document.createElement('div');
    overlay.className = 'lb-overlay';
    overlay.hidden = true;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Pratinjau gambar');
    overlay.innerHTML =
      '<figure class="lb-figure">' +
        '<img class="lb-img" alt="">' +
        '<figcaption class="lb-cap"></figcaption>' +
        '<a class="lb-full" target="_blank" rel="noopener">Buka ukuran penuh</a>' +
      '</figure>' +
      '<button type="button" class="lb-close" aria-label="Tutup pratinjau">&times;</button>';
    document.body.appendChild(overlay);

    figImg = overlay.querySelector('.lb-img');
    figCap = overlay.querySelector('.lb-cap');
    fullLink = overlay.querySelector('.lb-full');
    closeBtn = overlay.querySelector('.lb-close');

    // klik latar (di luar gambar dan keterangan) atau tombol tutup menutup pratinjau
    overlay.addEventListener('click', function (e) {
      var t = e.target;
      if (t === closeBtn || t === overlay || t.classList.contains('lb-figure')) closeLightbox();
    });
    figImg.addEventListener('load', sizeLightboxImage);
    window.addEventListener('resize', function () { if (isOpen()) sizeLightboxImage(); });
    document.addEventListener('keydown', function (e) {
      if (!isOpen()) return;
      if (e.key === 'Escape') { e.preventDefault(); closeLightbox(); }
      else if (e.key === 'Tab') trapFocus(e);
    });
  }

  function isOpen() { return !!overlay && !overlay.hidden; }

  // gambar kecil diperbesar sampai 1,7x, gambar tinggi (poster) selebar layar dan bisa digulir
  function sizeLightboxImage() {
    var nw = figImg.naturalWidth, nh = figImg.naturalHeight;
    if (!nw || !nh) return;
    var maxW = Math.min(window.innerWidth - 32, 1100);
    var w = Math.min(nw * 1.7, maxW);
    figImg.style.width = Math.round(w) + 'px';
    figImg.style.height = Math.round(w * nh / nw) + 'px';
  }

  function openLightbox(trigger) {
    if (!overlay) buildLightbox();
    var thumb = trigger.querySelector('img');
    var src = trigger.getAttribute('href');
    lastFocus = trigger;
    figImg.style.width = '';
    figImg.style.height = '';
    figImg.alt = trigger.getAttribute('data-alt') || (thumb && thumb.getAttribute('alt')) || '';
    figImg.src = src;
    figCap.textContent = trigger.getAttribute('data-caption') || '';
    figCap.hidden = !figCap.textContent;
    fullLink.href = src;
    overlay.hidden = false;
    overlay.scrollTop = 0;
    root.classList.add('lb-open');
    requestAnimationFrame(function () { overlay.classList.add('on'); });
    closeBtn.focus();
  }

  function closeLightbox() {
    if (!isOpen()) return;
    overlay.classList.remove('on');
    overlay.hidden = true;
    root.classList.remove('lb-open');
    figImg.removeAttribute('src');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    lastFocus = null;
  }

  // Tab hanya berputar di antara tombol tutup dan tautan "ukuran penuh"
  function trapFocus(e) {
    var items = [closeBtn, fullLink];
    var i = items.indexOf(document.activeElement);
    e.preventDefault();
    if (e.shiftKey) i = i <= 0 ? items.length - 1 : i - 1;
    else i = i === -1 || i === items.length - 1 ? 0 : i + 1;
    items[i].focus();
  }

  Array.prototype.forEach.call(triggers, function (t) {
    t.addEventListener('click', function (e) {
      // klik dengan Ctrl/Cmd/Shift atau tombol tengah tetap membuka tab baru seperti biasa
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      openLightbox(t);
    });
  });
})();

// ---- bilah progres scroll dan perjalanan scroll di Beranda ----
// Perjalanan (portal, benang, galeri proyek, titik WebGL) ada di assets/vendor/rita-journey.min.js,
// dibangun dari src/journey.js lewat tools/build.mjs. Mode ini dipilih skrip kecil di <head> index.html
// (kelas jr-live); bila bundel gagal dimuat atau tidak siap dalam 10 detik, halaman kembali ke versi statis.
// Parameter URL untuk uji: ?scene=off (selalu statis), ?scene=force (lewati pemeriksaan perangkat).
(function () {
  var script = document.currentScript;
  var root = document.documentElement;

  // ---- bilah progres scroll ----
  var bar = document.createElement('div');
  bar.className = 'scroll-progress';
  bar.setAttribute('aria-hidden', 'true');
  var fill = document.createElement('i');
  bar.appendChild(fill);
  document.body.appendChild(bar);
  // tinggi halaman disimpan (diukur ulang hanya saat ukuran berubah) dan posisi scroll dibaca di handler scroll,
  // jadi bingkai animasi hanya menulis transform tanpa memaksa layout
  var ticking = false, maxY = 1, p = 0;
  function measureMax() { maxY = Math.max(1, root.scrollHeight - window.innerHeight); }
  function onScroll() {
    p = Math.max(0, Math.min(1, window.scrollY / maxY));
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      fill.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    });
  }
  measureMax();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { measureMax(); onScroll(); });
  if ('ResizeObserver' in window) new ResizeObserver(function () { measureMax(); onScroll(); }).observe(document.body);
  window.addEventListener('load', function () { measureMax(); onScroll(); });
  onScroll();

  // ---- perjalanan scroll (hanya Beranda dalam mode jr-live) ----
  if (!root.classList.contains('jr-live')) return;
  var settled = false;
  function toStatic() {
    if (settled) return;
    settled = true;
    root.classList.remove('jr-live', 'jr-wide', 'story-live', 'story-ready');
  }
  var timer = setTimeout(toStatic, 10000);
  var base = script && script.src ? script.src.replace(/\?.*$/, '').replace(/[^\/]*$/, '') : '';
  var s = document.createElement('script');
  s.src = base + 'assets/vendor/rita-journey.min.js';
  s.async = true;
  s.onload = function () {
    clearTimeout(timer);
    if (settled) return;
    var ok = window.RitaJourney && window.RitaJourney.init({ force: /[?&]scene=force\b/.test(window.location.search) });
    if (ok) settled = true; else toStatic();
  };
  s.onerror = function () { clearTimeout(timer); toStatic(); };
  document.head.appendChild(s);
})();
