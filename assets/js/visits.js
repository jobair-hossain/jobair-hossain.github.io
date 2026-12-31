/* Visitor counter and "Visitor insights" panel. No cookies, no accounts, no personal data.
   Totals: the free Abacus counter (abacus.jasoncameron.dev). Each browser counts once as a visitor.
   Locations: a new visitor's approximate country, continent and US state (from get.geojs.io) add 1 to counters there.
   Every 3 hours .github/workflows/visitor-stats.yml gathers the locations into visitor-stats.json on the "stats" branch.
   Settings are on the <script> tag: data-ns (counter name), data-repo (GitHub repository), data-since (first day counted). */
(function () {
  var me = document.currentScript, ns = me.dataset.ns, since = me.dataset.since;
  if (!ns || !window.fetch || !window.Promise) return;
  var API = 'https://abacus.jasoncameron.dev';
  var STATS = 'https://raw.githubusercontent.com/jobair-hossain/' + me.dataset.repo + '/stats/visitor-stats.json';
  var lang = document.documentElement.lang || 'en';
  var T = ({
    en: { v: 'Visitors', p: 'Page views', c: 'Countries', s: 'US states', open: 'Insights', title: 'Visitor insights', live: 'Live statistics', upd: 'Locations updated {t}.', since: 'Counting since {d}.', ub: 'unique browsers', ap: 'all pages', ct: 'and territories', st: 'of 50 + DC', world: 'World', us: 'United States', all: 'Show all countries', wait: 'Locations are gathered every 3 hours. They will appear here after the next update.', few: 'Fewer', more: 'More', hint: 'Select a state to see its visitors.', foot: 'Each browser is counted once. Known search engines and bots are left out. Locations are approximate; IP addresses and names are never stored.', close: 'Close' },
    bn: { v: 'দর্শনার্থী', p: 'পৃষ্ঠা দেখা', c: 'দেশ', s: 'মার্কিন অঙ্গরাজ্য', open: 'বিস্তারিত', title: 'দর্শনার্থীর পরিসংখ্যান', live: 'লাইভ পরিসংখ্যান', upd: 'অবস্থান হালনাগাদ: {t}।', since: 'গণনা শুরু: {d}।', ub: 'স্বতন্ত্র ব্রাউজার', ap: 'সব পৃষ্ঠা', ct: 'ও অঞ্চল', st: '৫০টি + ডিসির মধ্যে', world: 'বিশ্ব', us: 'যুক্তরাষ্ট্র', all: 'সব দেশ দেখুন', wait: 'প্রতি ৩ ঘণ্টায় অবস্থান সংগ্রহ করা হয়। পরবর্তী হালনাগাদের পর এখানে দেখা যাবে।', few: 'কম', more: 'বেশি', hint: 'দর্শনার্থী দেখতে একটি অঙ্গরাজ্য বেছে নিন।', foot: 'প্রতিটি ব্রাউজার একবার গণনা করা হয়। পরিচিত সার্চ ইঞ্জিন ও বট বাদ দেওয়া হয়। অবস্থান আনুমানিক; আইপি ঠিকানা বা নাম কখনও সংরক্ষণ করা হয় না।', close: 'বন্ধ করুন' },
    zh: { v: '访客', p: '页面浏览', c: '国家/地区', s: '美国各州', open: '详情', title: '访客统计', live: '实时统计', upd: '地区数据更新于{t}。', since: '自{d}起统计。', ub: '独立浏览器', ap: '所有页面', ct: '含地区', st: '共 50 州及特区', world: '全球', us: '美国', all: '显示所有国家/地区', wait: '地区数据每 3 小时汇总一次，下次更新后将显示在此处。', few: '较少', more: '较多', hint: '选择一个州查看访客数。', foot: '每个浏览器只计一次，已知的搜索引擎和机器人不计入。位置为近似值；绝不保存 IP 地址或姓名。', close: '关闭' },
    ar: { v: 'الزوار', p: 'مشاهدات الصفحات', c: 'الدول', s: 'الولايات الأمريكية', open: 'التفاصيل', title: 'إحصاءات الزوار', live: 'إحصاءات مباشرة', upd: 'آخر تحديث للمواقع: {t}.', since: 'بدأ العدّ في {d}.', ub: 'متصفحات فريدة', ap: 'كل الصفحات', ct: 'والأقاليم', st: 'من 50 + العاصمة', world: 'العالم', us: 'الولايات المتحدة', all: 'عرض كل الدول', wait: 'تُجمع المواقع كل 3 ساعات، وستظهر هنا بعد التحديث القادم.', few: 'أقل', more: 'أكثر', hint: 'اختر ولاية لعرض عدد زوارها.', foot: 'يُحتسب كل متصفح مرة واحدة، وتُستبعد محركات البحث والروبوتات المعروفة. المواقع تقريبية، ولا تُحفظ عناوين IP أو الأسماء أبدًا.', close: 'إغلاق' },
    hi: { v: 'आगंतुक', p: 'पृष्ठ दृश्य', c: 'देश', s: 'अमेरिकी राज्य', open: 'विवरण', title: 'आगंतुक आँकड़े', live: 'लाइव आँकड़े', upd: 'स्थान अपडेट: {t}।', since: 'गिनती की शुरुआत: {d}।', ub: 'अलग-अलग ब्राउज़र', ap: 'सभी पृष्ठ', ct: 'और क्षेत्र', st: '50 + डीसी में से', world: 'विश्व', us: 'संयुक्त राज्य', all: 'सभी देश दिखाएँ', wait: 'स्थान हर 3 घंटे में जुटाए जाते हैं। अगले अपडेट के बाद यहाँ दिखेंगे।', few: 'कम', more: 'अधिक', hint: 'आगंतुक देखने के लिए कोई राज्य चुनें।', foot: 'हर ब्राउज़र एक बार गिना जाता है। ज्ञात सर्च इंजन और बॉट शामिल नहीं हैं। स्थान अनुमानित हैं; IP पते या नाम कभी सहेजे नहीं जाते।', close: 'बंद करें' },
    es: { v: 'Visitantes', p: 'Páginas vistas', c: 'Países', s: 'Estados de EE. UU.', open: 'Detalles', title: 'Estadísticas de visitas', live: 'Estadísticas en vivo', upd: 'Ubicaciones actualizadas {t}.', since: 'Recuento desde el {d}.', ub: 'navegadores únicos', ap: 'todas las páginas', ct: 'y territorios', st: 'de 50 + DC', world: 'Mundo', us: 'Estados Unidos', all: 'Mostrar todos los países', wait: 'Las ubicaciones se recopilan cada 3 horas. Aparecerán aquí tras la próxima actualización.', few: 'Menos', more: 'Más', hint: 'Seleccione un estado para ver sus visitantes.', foot: 'Cada navegador se cuenta una vez. Se excluyen los buscadores y bots conocidos. Las ubicaciones son aproximadas; nunca se guardan direcciones IP ni nombres.', close: 'Cerrar' },
    fr: { v: 'Visiteurs', p: 'Pages vues', c: 'Pays', s: 'États américains', open: 'Détails', title: 'Statistiques de visite', live: 'Statistiques en direct', upd: 'Localisations mises à jour {t}.', since: 'Comptage depuis le {d}.', ub: 'navigateurs uniques', ap: 'toutes les pages', ct: 'et territoires', st: 'sur 50 + DC', world: 'Monde', us: 'États-Unis', all: 'Afficher tous les pays', wait: 'Les localisations sont recueillies toutes les 3 heures. Elles apparaîtront ici après la prochaine mise à jour.', few: 'Moins', more: 'Plus', hint: 'Sélectionnez un État pour voir ses visiteurs.', foot: 'Chaque navigateur est compté une fois. Les moteurs de recherche et robots connus sont exclus. Les localisations sont approximatives ; aucune adresse IP ni aucun nom n’est conservé.', close: 'Fermer' },
    pt: { v: 'Visitantes', p: 'Visualizações', c: 'Países', s: 'Estados dos EUA', open: 'Detalhes', title: 'Estatísticas de visitas', live: 'Estatísticas ao vivo', upd: 'Locais atualizados {t}.', since: 'Contagem desde {d}.', ub: 'navegadores únicos', ap: 'todas as páginas', ct: 'e territórios', st: 'de 50 + DC', world: 'Mundo', us: 'Estados Unidos', all: 'Mostrar todos os países', wait: 'Os locais são reunidos a cada 3 horas. Aparecerão aqui após a próxima atualização.', few: 'Menos', more: 'Mais', hint: 'Selecione um estado para ver seus visitantes.', foot: 'Cada navegador é contado uma vez. Buscadores e robôs conhecidos são excluídos. Os locais são aproximados; endereços IP e nomes nunca são armazenados.', close: 'Fechar' },
    ru: { v: 'Посетители', p: 'Просмотры', c: 'Страны', s: 'Штаты США', open: 'Подробнее', title: 'Статистика посещений', live: 'Живая статистика', upd: 'География обновлена {t}.', since: 'Подсчёт ведётся с {d}.', ub: 'уникальные браузеры', ap: 'все страницы', ct: 'и территории', st: 'из 50 + округ Колумбия', world: 'Мир', us: 'США', all: 'Показать все страны', wait: 'География собирается каждые 3 часа и появится здесь после следующего обновления.', few: 'Меньше', more: 'Больше', hint: 'Выберите штат, чтобы увидеть число посетителей.', foot: 'Каждый браузер учитывается один раз. Известные поисковые системы и боты не учитываются. География приблизительная; IP-адреса и имена не сохраняются.', close: 'Закрыть' }
  })[lang.split('-')[0]];
  if (!T) return;

  var ST = { AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming', PR: 'Puerto Rico' };
  // tile map of the United States: state:row,column
  var GRID = 'AK:0,0 ME:0,10 WI:1,5 VT:1,9 NH:1,10 WA:2,0 ID:2,1 MT:2,2 ND:2,3 MN:2,4 IL:2,5 MI:2,6 NY:2,8 MA:2,9 OR:3,0 NV:3,1 WY:3,2 SD:3,3 IA:3,4 IN:3,5 OH:3,6 PA:3,7 NJ:3,8 CT:3,9 RI:3,10 CA:4,0 UT:4,1 CO:4,2 NE:4,3 MO:4,4 KY:4,5 WV:4,6 VA:4,7 MD:4,8 DE:4,9 AZ:5,1 NM:5,2 KS:5,3 AR:5,4 TN:5,5 NC:5,6 SC:5,7 DC:5,8 OK:6,3 LA:6,4 MS:6,5 AL:6,6 GA:6,7 HI:7,0 TX:7,3 FL:7,8 PR:7,10';

  var bot = navigator.webdriver || /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|monitor|checker/i.test(navigator.userAgent);
  var readOnly = bot || location.hostname !== 'jobair-hossain.github.io'; // previews only read the counts, never add to them
  function once(k) { try { if (localStorage.getItem(k)) return false; localStorage.setItem(k, '1'); return true; } catch (e) { return false; } }
  function call(op, key) {
    return fetch(API + '/' + op + '/' + ns + '/' + key).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { return j && typeof j.value === 'number' ? j.value : null; }).catch(function () { return null; });
  }
  function recordPlace() {
    if (readOnly || !once(ns + '-geo')) return;
    fetch('https://get.geojs.io/v1/ip/geo.json').then(function (r) { return r.json(); }).then(function (g) {
      var c = (g.country_code || '').toUpperCase(), k = (g.continent_code || '').toUpperCase();
      if (/^[A-Z]{2}$/.test(c)) call('hit', 'geo-c-' + c);
      if (/^(NA|SA|EU|AS|AF|OC|AN)$/.test(k)) call('hit', 'geo-k-' + k);
      var s = c === 'US' && Object.keys(ST).filter(function (x) { return ST[x] === g.region; })[0];
      if (s) call('hit', 'geo-s-' + s);
    }).catch(function () {});
  }

  var loc = lang + '-u-nu-latn';
  function fmt(n) { return n == null ? '–' : n.toLocaleString(loc); }
  function sorted(o) { return Object.keys(o || {}).map(function (k) { return [k, o[k]]; }).filter(function (e) { return e[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; }); }
  var regions = null; try { regions = new Intl.DisplayNames([lang], { type: 'region' }); } catch (e) {}
  function country(c) { try { return regions.of(c); } catch (e) { return c; } }
  function flag(c) { return String.fromCodePoint(127397 + c.charCodeAt(0), 127397 + c.charCodeAt(1)); }
  function ago(iso) {
    var m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
    try { var f = new Intl.RelativeTimeFormat(loc, { numeric: 'always' }); return m < 90 ? f.format(-m, 'minute') : m < 2880 ? f.format(-Math.round(m / 60), 'hour') : f.format(-Math.round(m / 1440), 'day'); } catch (e) { return iso.slice(0, 10); }
  }
  function day(d) { return new Date(d + 'T12:00:00Z').toLocaleDateString(loc, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }); }

  var total = { v: null, p: null }, geo = {}, pill, dlg;
  function item(label, n) { return '<span class="vz-item"><span>' + label + '</span><b>' + fmt(n) + '</b></span>'; }
  function drawPill() {
    var c = sorted(geo.countries).length;
    pill.innerHTML = '<i class="vz-live" aria-hidden="true"></i>' + item(T.v, total.v) + item(T.p, total.p) + (c ? item(T.c, c) : '') + '<span class="vz-open">' + T.open + '</span>';
    pill.setAttribute('aria-haspopup', 'dialog');
  }
  function kpi(label, n, sub) { return '<div class="vz-kpi"><span>' + label + '</span><b>' + fmt(n) + '</b><small>' + sub + '</small></div>'; }
  function rows(list, name, icon) {
    var max = list.length ? list[0][1] : 1, sum = list.reduce(function (a, e) { return a + e[1]; }, 0) || 1;
    return list.map(function (e, i) {
      return '<li' + (i > 7 ? ' class="vz-extra"' : '') + '><span class="vz-flag" aria-hidden="true">' + icon(e[0]) + '</span><span class="vz-name">' + name(e[0]) + '</span><span class="vz-bar"><i style="width:' + (e[1] / max * 100).toFixed(1) + '%"></i></span><b>' + fmt(e[1]) + '</b><small>' + (e[1] / sum < .005 ? '&lt;1' : Math.round(e[1] / sum * 100)) + '%</small></li>';
    }).join('');
  }
  function show() {
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.className = 'vz'; dlg.setAttribute('aria-labelledby', 'vz-title');
      document.body.appendChild(dlg);
      dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    }
    var C = sorted(geo.countries), S = sorted(geo.states), max = S.length ? S[0][1] : 1;
    var tiles = GRID.split(' ').map(function (g) {
      var s = g.slice(0, 2), p = g.slice(3).split(','), n = (geo.states || {})[s] || 0, l = n ? Math.min(4, 1 + Math.floor(Math.sqrt(n / max) * 3.999)) : 0;
      return '<button type="button" class="vz-l' + l + '" data-s="' + s + '" style="grid-area:' + (+p[0] + 1) + '/' + (+p[1] + 1) + '" aria-label="' + ST[s] + ': ' + fmt(n) + '">' + s + '</button>';
    }).join('');
    dlg.classList.remove('vz-all');
    dlg.innerHTML = '<div class="vz-in"><div class="vz-head"><div><p class="vz-eyebrow"><i class="vz-live" aria-hidden="true"></i>' + T.live + '</p><h2 id="vz-title">' + T.title + '</h2><p class="vz-sub">' +
      (since ? T.since.replace('{d}', day(since)) + ' ' : '') + (geo.updated ? T.upd.replace('{t}', ago(geo.updated)) : '') + '</p></div><button type="button" class="vz-close" aria-label="' + T.close + '">✕</button></div>' +
      '<div class="vz-kpis">' + kpi(T.v, total.v, T.ub) + kpi(T.p, total.p, T.ap) + kpi(T.c, C.length || null, T.ct) + kpi(T.s, S.length || null, T.st) + '</div>' +
      (C.length ? '<div class="vz-tabs" role="tablist"><button type="button" role="tab" id="vz-t0" aria-controls="vz-p0" aria-selected="true">' + T.world + '</button><button type="button" role="tab" id="vz-t1" aria-controls="vz-p1" aria-selected="false" tabindex="-1">' + T.us + '</button></div>' +
        '<div id="vz-p0" role="tabpanel" aria-labelledby="vz-t0"><ol class="vz-list">' + rows(C, country, flag) + '</ol>' + (C.length > 8 ? '<button type="button" class="vz-more">' + T.all + '</button>' : '') + '</div>' +
        '<div id="vz-p1" role="tabpanel" aria-labelledby="vz-t1" hidden><div class="vz-us"><div><div class="vz-map" dir="ltr">' + tiles + '</div><p class="vz-key">' + T.few + '<i class="vz-l1"></i><i class="vz-l2"></i><i class="vz-l3"></i><i class="vz-l4"></i>' + T.more + '</p></div><div><p class="vz-pick" aria-live="polite">' + T.hint + '</p><ol class="vz-list vz-short">' + rows(S.slice(0, 6), function (s) { return ST[s] || s; }, function (s) { return s; }) + '</ol></div></div></div>'
        : '<p class="vz-wait">' + T.wait + '</p>') +
      '<p class="vz-foot">' + T.foot + '</p></div>';
    var $ = function (q) { return Array.prototype.slice.call(dlg.querySelectorAll(q)); }, tabs = $('[role=tab]');
    function pick(i) { tabs.forEach(function (t, j) { t.setAttribute('aria-selected', i === j); t.tabIndex = i === j ? 0 : -1; dlg.querySelector('#vz-p' + j).hidden = i !== j; }); }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { pick(i); });
      t.addEventListener('keydown', function (e) { if (/^Arrow(Left|Right)$/.test(e.key)) { pick(1 - i); tabs[1 - i].focus(); } });
    });
    $('.vz-close')[0].addEventListener('click', function () { dlg.close(); });
    $('.vz-more').forEach(function (b) { b.addEventListener('click', function () { dlg.classList.add('vz-all'); b.remove(); }); });
    $('.vz-map button').forEach(function (b) {
      function sel() { $('.vz-map button').forEach(function (x) { x.classList.toggle('on', x === b); }); $('.vz-pick')[0].innerHTML = '<b>' + ST[b.dataset.s] + '</b> ' + T.v + ': ' + fmt((geo.states || {})[b.dataset.s] || 0); }
      b.addEventListener('click', sel); b.addEventListener('pointerenter', sel); b.addEventListener('focus', sel);
    });
    dlg.showModal();
  }

  recordPlace();
  Promise.all([call(!readOnly && once(ns + '-seen') ? 'hit' : 'get', 'visitors'), call(readOnly ? 'get' : 'hit', 'pageviews'),
    fetch(STATS).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; })]).then(function (r) {
    var place = document.querySelector('.site-footer .footer-bottom') || document.querySelector('.site-footer');
    if (r[0] == null || r[1] == null || !place) return; // counter unreachable: show nothing
    total = { v: r[0], p: r[1] }; geo = r[2] || {};
    pill = document.createElement('button'); pill.type = 'button'; pill.className = 'vz-pill';
    drawPill(); pill.addEventListener('click', show);
    place.insertBefore(pill, place.querySelector('.to-top'));
  });
})();
