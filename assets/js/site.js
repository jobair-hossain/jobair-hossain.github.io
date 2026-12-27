(function () {
  var root = document.documentElement;
  var T = window.SITE_I18N || {};

  // Theme toggle (remembers the visitor's choice; otherwise follows the system)
  function current() {
    if (root.dataset.theme) return root.dataset.theme;
    return window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-theme-toggle]');
    if (!t) return;
    var next = current() === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (err) {}
  });

  document.addEventListener('DOMContentLoaded', function () {
    var header = document.querySelector('[data-header]');

    // Header shadow once the page scrolls
    var onScroll = function () { header && header.classList.toggle('scrolled', window.scrollY > 8); };
    onScroll(); window.addEventListener('scroll', onScroll, { passive: true });

    // Mobile menu
    var menuBtn = document.querySelector('[data-menu-toggle]');
    if (menuBtn) {
      var close = function () { document.body.classList.remove('nav-open'); menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.setAttribute('aria-label', T.openMenu || 'Open menu'); };
      menuBtn.addEventListener('click', function () {
        var open = document.body.classList.toggle('nav-open');
        menuBtn.setAttribute('aria-expanded', String(open));
        menuBtn.setAttribute('aria-label', open ? (T.closeMenu || 'Close menu') : (T.openMenu || 'Open menu'));
      });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
      document.querySelectorAll('#main-nav a').forEach(function (a) { a.addEventListener('click', close); });
    }

    // Recent activities: show the latest six, expand on request
    var news = document.querySelector('[data-collapsible]');
    var newsBtn = document.querySelector('[data-news-toggle]');
    if (news && newsBtn) {
      news.setAttribute('data-collapsed', '');
      var label = newsBtn.textContent;
      newsBtn.addEventListener('click', function () {
        var collapsed = news.hasAttribute('data-collapsed');
        if (collapsed) news.removeAttribute('data-collapsed'); else news.setAttribute('data-collapsed', '');
        newsBtn.textContent = collapsed ? (T.fewer || 'Show fewer') : label;
        newsBtn.setAttribute('aria-expanded', String(collapsed));
        if (!collapsed) news.scrollIntoView({ block: 'start' });
      });
    }

    // Publication filter
    var filter = document.querySelector('[data-pub-filter]');
    if (filter) {
      var pubs = Array.prototype.slice.call(document.querySelectorAll('.pub'));
      var groups = document.querySelectorAll('.pub-group');
      var empty = document.querySelector('.pub-empty');
      pubs.forEach(function (p) { p.dataset.text = p.textContent.toLowerCase().replace(/\s+/g, ' '); });
      filter.addEventListener('input', function () {
        var q = filter.value.trim().toLowerCase();
        var shown = 0;
        pubs.forEach(function (p) { var ok = !q || p.dataset.text.indexOf(q) !== -1; p.hidden = !ok; if (ok) shown++; });
        groups.forEach(function (g) {
          var n = g.querySelectorAll('.pub:not([hidden])').length;
          g.classList.toggle('is-empty', n === 0);
          var c = g.querySelector('.count'); if (c) c.textContent = n;
        });
        if (empty) empty.hidden = shown !== 0;
      });
    }

    // Table of contents: highlight the section in view
    var tocLinks = document.querySelectorAll('.toc a');
    if (tocLinks.length && 'IntersectionObserver' in window) {
      var map = {};
      tocLinks.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
      var visible = {};
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { visible[en.target.id] = en.isIntersecting; });
        var first = null;
        Object.keys(map).some(function (id) { if (visible[id]) { first = id; return true; } return false; });
        if (first) tocLinks.forEach(function (a) { a.classList.toggle('active', a === map[first]); });
      }, { rootMargin: '-80px 0px -55% 0px' });
      Object.keys(map).forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
    }
    // Feature icons draw themselves in as they scroll into view
    var tiles = document.querySelectorAll('.qt');
    if ('IntersectionObserver' in window) {
      var tio = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); tio.unobserve(en.target); } });
      }, { rootMargin: '0px 0px -8% 0px' });
      tiles.forEach(function (t) { tio.observe(t); });
    } else { tiles.forEach(function (t) { t.classList.add('in'); }); }

    // Language menu: keeps the section the visitor is reading, closes on outside click or Escape
    var lang = document.querySelector('.lang');
    if (lang) {
      lang.addEventListener('click', function (e) {
        var a = e.target.closest('.lang-menu a');
        if (a) a.href = a.getAttribute('href').split('#')[0] + location.hash;
      });
      document.addEventListener('click', function (e) { if (!e.target.closest('.lang')) lang.open = false; });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && lang.open) { lang.open = false; lang.querySelector('summary').focus(); } });
    }

    // Font style menu (remembered per visitor)
    var fBtn = document.querySelector('[data-font-toggle]'), fMenu = document.getElementById('font-menu');
    if (fBtn && fMenu) {
      var opts = fMenu.querySelectorAll('.font-opt');
      var loaded = {};
      var load = function (css) {
        if (!css || loaded[css]) return; loaded[css] = 1;
        var l = document.createElement('link'); l.rel = 'stylesheet';
        l.href = 'https://fonts.googleapis.com/css2?family=' + css + '&display=swap'; document.head.appendChild(l);
      };
      var mark = function () {
        var cur = root.dataset.font || 'classic';
        opts.forEach(function (o) { o.setAttribute('aria-checked', String(o.dataset.font === cur)); });
      };
      var setOpen = function (open) {
        fMenu.classList.toggle('open', open); fBtn.setAttribute('aria-expanded', String(open));
        if (open) { opts.forEach(function (o) { load(o.dataset.css); }); mark(); (fMenu.querySelector('[aria-checked="true"]') || opts[0]).focus(); }
      };
      fBtn.addEventListener('click', function (e) { e.stopPropagation(); setOpen(!fMenu.classList.contains('open')); });
      opts.forEach(function (o, i) {
        o.addEventListener('click', function () {
          var k = o.dataset.font;
          if (k === 'classic') delete root.dataset.font; else root.dataset.font = k;
          try { k === 'classic' ? localStorage.removeItem('font') : localStorage.setItem('font', k); } catch (err) {}
          mark(); setOpen(false); fBtn.focus();
          window.dispatchEvent(new Event('fontchange'));
        });
        o.addEventListener('keydown', function (e) {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); opts[(i + (e.key === 'ArrowDown' ? 1 : opts.length - 1)) % opts.length].focus(); }
        });
      });
      document.addEventListener('click', function (e) { if (!e.target.closest('.font-wrap')) setOpen(false); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && fMenu.classList.contains('open')) { setOpen(false); fBtn.focus(); } });
    }
  });
})();
