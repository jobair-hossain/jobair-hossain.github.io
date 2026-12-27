"""Builds the translated copies of the site: /bn/, /zh/, /ar/ ...

Called by src/build.py after the English pages are written. Each file in lang/ maps
English text to its translation. English text without a translation stays in English
and is listed at the end of the build. keep.json lists text that stays in English on
purpose (names, paper titles, venues). Never edit the language folders by hand.
"""
import os, re, json, datetime
from bs4 import BeautifulSoup, NavigableString, Comment
from segments import *

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = 'https://jobair-hossain.github.io'
# code: (own name, html lang, og locale, extra web font)
LANGS = {
    'en': ('English', 'en', 'en_US', ''),
    'bn': ('বাংলা', 'bn', 'bn_BD', 'Noto+Sans+Bengali:wght@400;500;600;700'),
    'zh': ('中文', 'zh-Hans', 'zh_CN', ''),
    'ar': ('العربية', 'ar', 'ar_AR', 'Noto+Sans+Arabic:wght@400;500;600;700'),
    'hi': ('हिन्दी', 'hi', 'hi_IN', 'Noto+Sans+Devanagari:wght@400;500;600;700'),
    'es': ('Español', 'es', 'es_ES', ''),
    'fr': ('Français', 'fr', 'fr_FR', ''),
    'pt': ('Português', 'pt', 'pt_BR', ''),
    'ru': ('Русский', 'ru', 'ru_RU', ''),
}
LANGS = {c: v for c, v in LANGS.items() if c == 'en' or os.path.exists(f'{HERE}/lang/{c}.json')}
KEEP = set(json.load(open(f'{HERE}/keep.json', encoding='utf-8')))
MONTHS = 'January February March April May June July August September October November December'.split()
M = '|'.join(MONTHS)
DATE = re.compile(rf'^(?:(?:{M}) )?\d{{4}}(?:–(?:(?:{M}) )?(?:\d{{4}}|Present))?$')
FIELD = re.compile(r'^(<1>)(Role|Status|Budget|Recipients)(</1>)(.*)$')
missing = {}

def path(code, url): return url if code == 'en' else f'/{code}{url}'

def menu(code, url, label):
    if url not in PAGE_URLS: url = '/'
    tick = '<svg class="i" aria-hidden="true"><use href="#i-check"/></svg>'
    items = ''.join(f'<a href="{path(c, url)}" lang="{v[1]}" hreflang="{v[1]}"{" aria-current=true" if c == code else ""}>{v[0]}{tick if c == code else ""}</a>'
                    for c, v in LANGS.items())
    return (f'<details class="lang" translate="no"><summary class="icon-btn" aria-label="{label}: {LANGS[code][0]}" title="{label}">'
            f'<svg class="i" aria-hidden="true"><use href="#i-globe"/></svg></summary><div class="lang-menu">{items}</div></details>')
PAGE_URLS = ['/', '/research/', '/publications/', '/teaching/', '/students/', '/award/', '/activities/', '/media/']

def alternates(url):
    if url not in PAGE_URLS: return ''
    return '\n'.join([f'<link rel="alternate" hreflang="{v[1]}" href="{SITE}{path(c, url)}">' for c, v in LANGS.items()]
                     + [f'<link rel="alternate" hreflang="x-default" href="{SITE}{url}">'])

def sitemap(urls):
    rows = []
    for u in urls:
        alt = ''.join(f'<xhtml:link rel="alternate" hreflang="{v[1]}" href="{SITE}{path(c, u)}"/>' for c, v in LANGS.items())
        rows += [f'<url><loc>{SITE}{path(c, u)}</loc><lastmod>{datetime.date.today()}</lastmod>{alt}</url>' for c in LANGS]
    return ('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
            + '\n'.join(rows) + '\n</urlset>\n')

def translator(code, tr):
    months, form, present = tr['@months'], tr['@date'], tr['@present']
    def date(s):
        s = re.sub(rf'({M}) (\d{{4}})', lambda m: form.replace('{m}', months[MONTHS.index(m[1])]).replace('{y}', m[2]), s)
        return s.replace('Present', present)
    def t(s):
        """Translation of a segment, or None to keep the English."""
        s = norm(s)
        if s in tr: return tr[s]
        parts = re.split(r';<1/>', s)
        if all(DATE.match(x) for x in parts): return ';<1/>'.join(date(x) for x in parts) if re.search('[A-Z]', s) else None
        m = re.match(rf'^Last updated ((?:{M}) \d{{4}})$', s)
        if m: return tr['@updated'].replace('{d}', date(m[1]))
        m = FIELD.match(s)
        if m: return m[1] + tr[m[2]] + m[3] + (t(m[4]) or m[4])
        m = re.match(r'^Submitted to (.+)\.$', s)
        if m: return tr['@submitted'].replace('{v}', m[1])
        pre, core, suf = peel(s)
        suf = date(suf) if 'Present' in suf else suf
        if core in tr: core = tr[core]
        elif core in KEEP or not LETTER.search(re.sub(r'<[^>]+>', '', core)):
            if 'Present' not in s: return None
            return pre + core + suf
        else: missing.setdefault(code, set()).add(core); return None
        return pre + core + suf
    return t

def page(code, tr, url, src):
    rtl, t = code == 'ar', translator(code, tr)
    soup = BeautifulSoup(src, 'html.parser')
    for c in soup.find_all(string=lambda s: isinstance(s, Comment)): c.extract()
    title = t(soup.title.get_text()) or soup.title.get_text(); soup.title.string = title
    m = soup.find('meta', {'name': 'description'}); d = t(m['content']) or m['content']; m['content'] = d
    for prop, val in [('og:title', title), ('og:description', d), ('og:url', SITE + path(code, url))]:
        soup.find('meta', {'property': prop})['content'] = val
    soup.find('link', rel='canonical')['href'] = SITE + path(code, url)
    for s in soup.find_all('script', type='application/ld+json'): s.decompose()
    first = soup.head.find('script')
    first.insert_before(soup.new_tag('meta', attrs={'property': 'og:locale', 'content': LANGS[code][2]}))
    if LANGS[code][3]: first.insert_before(soup.new_tag('link', rel='stylesheet', href=f'https://fonts.googleapis.com/css2?family={LANGS[code][3]}&display=swap'))
    js = soup.new_tag('script')
    js.string = 'window.SITE_I18N=' + json.dumps({'openMenu': tr['Open menu'], 'closeMenu': tr['@close'], 'fewer': tr['@fewer'],
                                                 **({'lab': tr['@lab']} if url == '/research/' else {})}, ensure_ascii=False)
    first.insert_before(js)

    def english(el):
        if isinstance(el, NavigableString): return
        if not rtl: el['lang'] = 'en'; return
        w = soup.new_tag('bdi', lang='en', dir='ltr')
        kids, icon = list(el.contents), lambda c: getattr(c, 'name', None) in ('svg', 'img') or (isinstance(c, NavigableString) and not c.strip())
        while kids and icon(kids[0]): kids.pop(0)      # icons stay outside, so they sit on the correct side
        while kids and icon(kids[-1]): kids.pop()
        kids[0].insert_before(w)
        for c in kids: w.append(c.extract())
    for b in blocks(soup.body):
        if isinstance(b, NavigableString):
            raw = str(b); v = t(raw)
            if v: b.replace_with(raw[:len(raw) - len(raw.lstrip())] + v + raw[len(raw.rstrip()):])
            continue
        s, tags = encode(b); v = t(s)
        if v is None:
            if LETTER.search(b.get_text()): english(b)
        else: decode(soup, b, v, tags)
    for el in soup.body.find_all(True):
        if el.find_parent('svg') or el.find_parent('details', class_='lang'): continue
        for a in ATTRS:
            v = el.get(a) and t(el[a])
            if v: el[a] = v
    soup.find('details', class_='lang').replace_with(BeautifulSoup(menu(code, url, tr['@language']), 'html.parser'))
    note = tr['@note'].replace('<1>', f'<a href="{url}" hreflang="en">').replace('</1>', '</a>')
    soup.select_one('.footer-bottom p').insert_after(BeautifulSoup(f'<p class="i18n-note">{note}</p>', 'html.parser'))
    for a in soup.body.find_all('a', href=True):
        if a.find_parent('details', class_='lang') or a.get('hreflang'): continue
        base, _, frag = a['href'].partition('#'); frag = '#' + frag if frag else ''
        if base in PAGE_URLS: a['href'] = path(code, base) + frag
        else:   # the Q-SHIELD Lab site has the same languages
            m = re.match(r'^https://jobair-hossain\.github\.io/Q-Shield-Lab/([a-z]+\.html)?$', base)
            if m: a['href'] = f'{SITE}/Q-Shield-Lab/{code}/{m[1] or ""}{frag}'
    soup.html['lang'] = LANGS[code][1]
    if rtl: soup.html['dir'] = 'rtl'
    return re.sub(r'\n\s*\n+', '\n', str(soup))

def build(root, urls):
    for code in LANGS:
        if code == 'en': continue
        tr = json.load(open(f'{HERE}/lang/{code}.json', encoding='utf-8'))
        for u in urls:
            src = open(f'{root}{u}index.html', encoding='utf-8').read()
            out = f'{root}{path(code, u)}index.html'; os.makedirs(os.path.dirname(out), exist_ok=True)
            open(out, 'w', encoding='utf-8').write(page(code, tr, u, src))
    print(len(LANGS), 'languages')
    for c, m in missing.items():
        print(f'\n{c}: {len(m)} text(s) still in English')
        for s in sorted(m): print('   ', s[:110])
