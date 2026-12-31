#!/usr/bin/env python3
"""Builds the static site from src/content/pages.json.

Usage:  python3 src/build.py
Edit page text in src/content/pages.json (HTML strings), then rebuild.
Shared header, navigation, footer and icons live in this file.
Translations live in src/i18n/lang/*.json; the language folders (/bn/, /zh/ ...) are generated.
Requires: pip install beautifulsoup4
"""
import json, os, re, sys, datetime, html
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'i18n'))
import translate
from qicons import tile, SPRITE_TO_ART, SECTION_ART

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src')
SITE = 'https://jobair-hossain.github.io'
NAME = 'Md Jobair Hossain Faruk, Ph.D.'
CV = '/files/Md-Jobair-Hossain-Faruk-CV.pdf'
UPDATED = datetime.date.today().strftime('%B %Y')

content = json.load(open(os.path.join(SRC, 'content', 'pages.json')))

PAGES = [
    # key, url, nav label, page title, eyebrow, description
    ('home', '/', 'Home', NAME, None,
     'Academic website of Dr. Md Jobair Hossain Faruk, Tenure-Track Assistant Professor in the Department of Computer Science and Engineering at the University of Central Arkansas and lead of the Q-SHIELD Lab.'),
    ('research', '/research/', 'Research', 'Research', 'Research',
     'Research interests, areas and projects in cybersecurity, health informatics, quantum machine learning and software engineering.'),
    ('publications', '/publications/', 'Publications', 'Publications', 'Scholarship',
     'Journal articles, conference papers, book chapters and student publications by Md Jobair Hossain Faruk.'),
    ('teaching', '/teaching/', 'Teaching', 'Teaching', 'Teaching',
     'Courses taught, developed and supported by Md Jobair Hossain Faruk.'),
    ('students', '/students/', 'Students', 'Students', 'Mentoring',
     'Research opportunities for students, and current and past students mentored by Md Jobair Hossain Faruk.'),
    ('award', '/award/', 'Grants & Awards', 'Grants &amp; Awards', 'Recognition',
     'Fellowships, grants, awards and academic honors.'),
    ('activities', '/activities/', 'Activities', 'Professional Activities', 'Service',
     'Invited talks, professional service, development, leadership and memberships.'),
    ('media', '/media/', 'Media', 'Media', 'In the News',
     'Selected media coverage of academic, research and professional activities.'),
]

ICONS = {
    'shield': '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    'pulse': '<path d="M3 12h4l2.5-6 4 12 2.5-6H21"/>',
    'atom': '<circle cx="12" cy="12" r="1.6"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>',
    'code': '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
    'award': '<circle cx="12" cy="9" r="6"/><path d="M8.5 14L7 21l5-3 5 3-1.5-7"/>',
    'globe': '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    'file': '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
    'doc': '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5"/>',
    'mail': '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    'scholar': '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5M22 9v6"/>',
    'orcid': '<circle cx="12" cy="12" r="9"/><path d="M9 8v.01M9 11v6M12.5 8v9H14a4.5 4.5 0 0 0 0-9z"/>',
    'github': '<path d="M9 19c-4 1.5-4-2-6-2.5m12 4.5v-3.5a3 3 0 0 0-.9-2.3c3-.3 6-1.5 6-6.5a5 5 0 0 0-1.4-3.6 4.7 4.7 0 0 0-.1-3.6s-1.1-.3-3.6 1.4a12.3 12.3 0 0 0-6.4 0C6.1 1.2 5 1.5 5 1.5a4.7 4.7 0 0 0-.1 3.6A5 5 0 0 0 3.5 8.7c0 5 3 6.2 6 6.5a3 3 0 0 0-.9 2.3V21"/>',
    'linkedin': '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/>',
    'building': '<path d="M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16M15 9h4a1 1 0 0 1 1 1v11M3 21h18M8 8h3M8 12h3M8 16h3"/>',
    'pin': '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    'ext': '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    'arrow': '<path d="M5 12h14M13 6l6 6-6 6"/>',
    'book': '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    'users': '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    'search': '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    'news': '<path d="M4 5h13v14H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v8a2 2 0 0 1-2 2M8 9h5M8 13h5"/>',
    'sun': '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    'moon': '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    'menu': '<path d="M4 7h16M4 12h16M4 17h16"/>',
    'close': '<path d="M6 6l12 12M18 6L6 18"/>',
    'up': '<path d="M6 15l6-6 6 6"/>',
    'type': '<path d="M3 19l5-14 5 14M5 14h6"/><path d="M15.5 12.5a3 3 0 0 1 5.5 1.6V19M21 15.6c-1.2-.4-5.5-.6-5.5 1.6 0 2.4 4.2 2.2 5.5-.4"/>',
    'check': '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
}
SPRITE = ('<svg width="0" height="0" style="position:absolute" aria-hidden="true">' +
          ''.join(f'<symbol id="i-{k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" '
                  f'stroke-linecap="round" stroke-linejoin="round">{v}</symbol>' for k, v in ICONS.items()) + '</svg>')

def icon(n, cls='i'):
    return f'<svg class="{cls}" aria-hidden="true"><use href="#i-{n}"/></svg>'

def nav(active):
    items = []
    for key, url, label, *_ in PAGES:
        cur = ' aria-current="page"' if key == active else ''
        items.append(f'<li><a href="{url}"{cur}>{html.escape(label)}</a></li>')
    items.append('<li><a class="nav-lab" href="https://jobair-hossain.github.io/Q-Shield-Lab/" target="_blank" rel="noopener">Q-SHIELD Lab</a></li>')
    return ''.join(items)

def header(active, url):
    return f'''<header class="site-header" data-header>
  <div class="wrap header-row">
    <a class="brand" href="/" aria-label="Md Jobair Hossain Faruk, home">
      <img class="mono mono-logo" src="/images/logo.svg" alt="" width="46" height="46">
      <span class="brand-text"><b>Md Jobair Hossain Faruk</b><small>Computer Science &amp; Engineering &middot; UCA</small></span>
    </a>
    <nav class="main-nav" id="main-nav" aria-label="Main">
      <ul>{nav(active)}</ul>
    </nav>
    <div class="header-actions">
      {translate.menu('en', url, 'Language')}
      <div class="font-wrap">
        <button class="icon-btn" type="button" data-font-toggle aria-haspopup="true" aria-expanded="false" aria-controls="font-menu" aria-label="Choose a font style">{icon('type')}</button>
        <div class="font-menu" id="font-menu" role="menu" aria-label="Font style">
          <p class="font-menu-head">Font style</p>
          {FONT_OPTS}
        </div>
      </div>
      <button class="icon-btn" type="button" data-theme-toggle aria-label="Switch color theme">{icon('moon', 'i i-moon')}{icon('sun', 'i i-sun')}</button>
      <button class="icon-btn menu-btn" type="button" data-menu-toggle aria-controls="main-nav" aria-expanded="false" aria-label="Open menu">{icon('menu', 'i i-menu')}{icon('close', 'i i-close')}</button>
    </div>
  </div>
</header>'''

def footer():
    links = ''.join(f'<li><a href="{u}">{html.escape(l)}</a></li>' for k, u, l, *_ in PAGES if k != 'home')
    return f'''<footer class="site-footer">
  <div class="wrap footer-grid">
    <div class="footer-brand">
      <div class="footer-id"><img class="footer-logo" src="/images/logo.svg" alt="" width="52" height="52"><p class="footer-name">Md Jobair Hossain Faruk, Ph.D.</p></div>
      <p><strong class="footer-role">Tenure-Track Assistant Professor</strong><br>Department of Computer Science and Engineering<br>University of Central Arkansas, Conway, Arkansas, USA</p>
      <p><a href="mailto:mhossainfaruk@uca.edu">{icon('mail')}mhossainfaruk@uca.edu</a></p>
    </div>
    <div>
      <p class="footer-head">Explore</p>
      <ul class="footer-links">{links}</ul>
    </div>
    <div>
      <p class="footer-head">Initiatives / Labs</p>
      <ul class="footer-links">
        <li><a href="https://jobair-hossain.github.io/Q-Shield-Lab/" target="_blank" rel="noopener">Q-SHIELD Lab</a></li>
        <li><a href="https://jobair-hossain.github.io/QAI-Innovators-Lab/" target="_blank" rel="noopener">Quantum-AI Innovators Lab</a></li>
        <li><a href="https://qryptence.com" target="_blank" rel="noopener">Qryptence AI</a></li>
      </ul>
      <p class="footer-head">Profiles</p>
      <ul class="footer-icons">
        <li><a href="https://scholar.google.com/citations?user=tN6WOm4AAAAJ" target="_blank" rel="noopener" aria-label="Google Scholar">{icon('scholar')}</a></li>
        <li><a href="https://orcid.org/0000-0002-6316-5334" target="_blank" rel="noopener" aria-label="ORCID">{icon('orcid')}</a></li>
        <li><a href="https://github.com/jobair-hossain" target="_blank" rel="noopener" aria-label="GitHub">{icon('github')}</a></li>
        <li><a href="https://www.linkedin.com/in/drjobair/" target="_blank" rel="noopener" aria-label="LinkedIn">{icon('linkedin')}</a></li>
        <li><a href="https://uca.edu/cse/facultystaff/md-jobair-hossain-faruk" target="_blank" rel="noopener" aria-label="UCA faculty profile">{icon('building')}</a></li>
      </ul>
    </div>
  </div>
  <div class="wrap footer-bottom">
    <p>&copy; {datetime.date.today().year} Md Jobair Hossain Faruk</p>
    <p>Last updated {UPDATED}</p>
    <a class="to-top" href="#top">{icon('up')}Back to top</a>
  </div>
</footer>'''

JSONLD = json.dumps({
    "@context": "https://schema.org", "@type": "Person",
    "name": "Md Jobair Hossain Faruk", "honorificSuffix": "Ph.D.",
    "jobTitle": "Tenure-Track Assistant Professor",
    "worksFor": {"@type": "CollegeOrUniversity", "name": "University of Central Arkansas"},
    "alumniOf": [{"@type": "CollegeOrUniversity", "name": n} for n in
                 ["New York Institute of Technology", "Kennesaw State University", "Sultan Idris Education University"]],
    "email": "mailto:mhossainfaruk@uca.edu", "url": SITE + "/", "image": SITE + "/images/jobair-hossain-faruk.jpg",
    "sameAs": ["https://scholar.google.com/citations?user=tN6WOm4AAAAJ", "https://orcid.org/0000-0002-6316-5334",
               "https://github.com/jobair-hossain", "https://www.linkedin.com/in/drjobair/",
               "https://uca.edu/cse/facultystaff/md-jobair-hossain-faruk"],
    "knowsAbout": ["Artificial Intelligence", "Quantum Machine Learning", "Cybersecurity", "Health Informatics", "Software Engineering"],
}, indent=None)

def head(title, desc, url, key):
    full = NAME if key == 'home' else f'{title} | {NAME}'
    ld = f'<script type="application/ld+json">{JSONLD}</script>' if key == 'home' else ''
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{full}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{SITE}{url}">
{translate.alternates(url)}
<meta property="og:type" content="{'profile' if key == 'home' else 'website'}">
<meta property="og:title" content="{full}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{SITE}{url}">
<meta property="og:image" content="{SITE}/images/jobair-hossain-faruk.jpg">
<meta name="twitter:card" content="summary">
<meta name="theme-color" content="#3b2170">
<link rel="icon" href="/images/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/images/favicon-32x32.png" sizes="32x32">
<link rel="apple-touch-icon" href="/images/apple-touch-icon-180x180.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Michroma&family=Exo+2:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="/assets/css/site.css?v=20261230">
<script>(function(){{var d=document.documentElement;d.classList.add('js');try{{var t=localStorage.getItem('theme');if(t)d.dataset.theme=t;{FONT_INIT}}}catch(e){{}}}})();</script>
<script src="/assets/js/site.js?v=20261227" defer></script>
<script src="/assets/js/visits.js?v=20261230" data-ns="jobair-hossain-faculty-site" data-repo="jobair-hossain.github.io" data-since="2026-12-30" defer></script>
<script src="/assets/js/quantum-field.js?v=20261227" defer></script>
{QLAB if key == 'research' else ''}
{ld}
</head>'''

def page_hero(title, eyebrow, intro, toc, lab=False):
    jump = ''
    if toc:
        jump = '<nav class="jump" aria-label="On this page"><ul>' + ''.join(
            f'<li><a href="#{a}">{t}</a></li>' for a, t in toc) + '</ul></nav>'
    return f'''<section class="page-hero" data-qfield{' data-qlab' if lab else ''}>
  <div class="hero-bg" aria-hidden="true"></div>
  <canvas class="qfield" aria-hidden="true"></canvas>
  {'<canvas class="qlab" aria-hidden="true"></canvas>' if lab else ''}
  {HINT}
  <div class="wrap">
    <p class="eyebrow eyebrow-light">{eyebrow}</p>
    <h1>{title}</h1>
    {f'<p class="page-lede">{intro}</p>' if intro else ''}
  </div>
</section>'''

QLAB = '<script src="/assets/js/quantum-lab.js?v=20261231" defer></script>'
HINT = '<p class="qhint" aria-hidden="true">Hover to measure &middot; click to send a quantum wave</p>'

# Visitor font choice: default Michroma + Exo 2; the others load only when chosen.
FONTS = [  # key, label, description, display family, google css family list
    ('classic', 'Classic', 'Michroma + Exo 2', 'Michroma', None),
    ('bold', 'Bold', 'Unbounded + Sora', 'Unbounded', 'Unbounded:wght@500;700&family=Sora:wght@400;500;600;700'),
    ('stylish', 'Stylish', 'Audiowide + Oxanium', 'Audiowide', 'Audiowide&family=Oxanium:wght@400;500;600;700'),
]
FONT_CSS = '{' + ','.join(f"{k}:'{css}'" for k, *_, css in FONTS if css) + '}'
FONT_INIT = ("var f=localStorage.getItem('font'),F=" + FONT_CSS + ";if(F[f]){d.dataset.font=f;var l=document.createElement('link');"
             "l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family='+F[f]+'&display=swap';document.head.appendChild(l);}")
FONT_OPTS = ''.join(
    f'<button class="font-opt" type="button" role="menuitemradio" aria-checked="false" data-font="{k}" data-css="{css or ""}">'
    f'<span class="sample" style="font-family:\'{fam}\'">Aa</span><span><b>{label}</b><small>{desc}</small></span>'
    f'<svg class="i tick" aria-hidden="true"><use href="#i-check"/></svg></button>'
    for k, label, desc, fam, css in FONTS)

SPRITE_TILE = re.compile(r'<span class="(?:area-icon|panel-icon)"><svg class="i" aria-hidden="true"><use href="#i-([a-z]+)"/></svg></span>')
SECTION_H2 = re.compile(r'(<section class="block[^"]*" id="([^"]+)">\s*<h2[^>]*>)')

NEWS_ART = [('Student Research', 'people'), ('Grant-Writing', 'growth'), ('Grant', 'grant'), ('Fellow', 'medal'), ('Ph.D.', 'cap'),
            ('Editor', 'journal'), ('Cohort', 'shield'), ('Innovators Lab', 'spark'), ('Q-SHIELD', 'atom'), ('Seminar', 'mic'),
            ('Keynote', 'mic'), ('Poster', 'podium'), ('Award', 'trophy'), ('Paper', 'screen'), ('Undergraduate', 'cap'),
            ('Workshop', 'qubit'), ('Working Group', 'qubit'), ('Scholar', 'medal'), ('Judge', 'clipboard'), ('Service', 'clipboard'),
            ('Conference', 'network'), ('Tinkerfest', 'spark')]
WORK_ART = [('Professor', 'university'), ('Trusted CI', 'shield'), ('NATO', 'network'), ('Teaching Assistant', 'book'), ('City University', 'shelf'),
            ('United Nations', 'screen'), ('SciAuth', 'idcard'), ('Kennesaw', 'health'), ('Material Handling', 'code')]
NEWS_LI = re.compile(r'<li class="news-item"><span class="news-year">(\d{4})</span><p><strong class="activity-title">(.*?)</strong>')
WORK_LI = re.compile(r'<li><div class="tl-dot" aria-hidden="true"></div><div class="tl-body"><h3>(.*?)</h3><p>(.*?)</p></div><span class="tl-date">(.*?)</span></li>')

def current(dates):
    """A role is current if it says Present or has not ended yet (an end month counts if given)."""
    if 'Present' in dates:
        return True
    end = dates.split(';')[0].split('–')[-1] if '–' in dates else ''
    year = re.search(r'(?:19|20)\d\d', end)
    if not year:
        return False
    months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
    month = next((i + 1 for i, m in enumerate(months) if m in end), 12)
    today = datetime.date.today()
    return (int(year.group()), month) >= (today.year, today.month)

def pick(table, text, default):
    return next((art for key, art in table if key in text), default)

def decorate(markup):
    """Swap plain icons for the animated seminar-style tiles."""
    markup = SPRITE_TILE.sub(lambda m: tile(SPRITE_TO_ART.get(m.group(1), 'atom')), markup)
    markup = SECTION_H2.sub(lambda m: m.group(1) + tile(SECTION_ART[m.group(2)], 'sm') if m.group(2) in SECTION_ART else m.group(1), markup)
    markup = markup.replace('<div class="panel panel-accent opp">', '<div class="panel panel-accent opp">' + tile('spark'), 1)
    markup = markup.replace('<canvas class="qfield" aria-hidden="true"></canvas>\n  <div class="wrap hero-grid">',
                            '<canvas class="qfield" aria-hidden="true"></canvas>\n  ' + HINT + '\n  <div class="wrap hero-grid">', 1)
    markup = re.sub(r'<div class="panel people-panel" data-art="([a-z]+)">', lambda m: m.group(0) + tile(m.group(1)), markup)
    # news: an icon for each item, the year above its headline (as on the Q-SHIELD Lab site)
    markup = NEWS_LI.sub(lambda m: f'<li class="news-item">{tile(pick(NEWS_ART, m.group(2), "news"), "xs")}<p><span class="news-year">{m.group(1)}</span>'
                                   f'<strong class="activity-title">{m.group(2)}</strong>', markup)
    # work history: date, rail, and a card with an icon for each role
    markup = WORK_LI.sub(lambda m: f'<li class="tl-item{" is-current" if current(m.group(3)) else ""}"><span class="tl-date">{m.group(3).replace("; ", ";<br>")}</span>'
                                   f'<div class="tl-dot" aria-hidden="true"></div><div class="tl-card">{tile(pick(WORK_ART, m.group(1) + m.group(2), "university"), "sm")}'
                                   f'<div class="tl-body"><h3>{m.group(1)}</h3><p>{m.group(2)}</p></div></div></li>', markup)
    return markup

def render(key, url, label, title, eyebrow, desc):
    c = content[key]
    if key == 'home':
        main = c
    else:
        body, toc, intro = (c + [None, None])[:3] if isinstance(c, list) else (c, None, None)
        if key == 'research':
            intro = None
        toc_html = ''
        if toc:
            toc_html = ('<aside class="toc" aria-label="On this page"><p class="toc-head">On this page</p><ul>' +
                        ''.join(f'<li><a href="#{a}">{t}</a></li>' for a, t in toc) + '</ul></aside>')
        main = page_hero(title, eyebrow, intro, None, lab=(key == 'research')) + f'''
<div class="wrap page-grid{' has-toc' if toc else ''}">
  {toc_html}
  <div class="page-body page-{key}">
{body}
  </div>
</div>'''
    main = decorate(main)
    return f'''{head(title, desc, url, key)}
<body id="top" class="pg-{key}">
{SPRITE}
<a class="skip" href="#main">Skip to content</a>
{header(key, url)}
<main id="main">
{main}
</main>
{footer()}
</body>
</html>
'''

def write(path, text):
    full = os.path.join(ROOT, path.lstrip('/'))
    if full.endswith('/'):
        full += 'index.html'
    os.makedirs(os.path.dirname(full), exist_ok=True)
    open(full, 'w').write(text)
    return full

for p in PAGES:
    write(p[1], render(*p))

# 404
nf_body = f'''<section class="block notfound">
  <p class="lead">Sorry, but the page you were trying to view does not exist.</p>
  <p><a class="btn btn-primary" href="/">{icon('arrow')}Go to the home page</a></p>
</section>'''
content['notfound'] = [nf_body, None, None]
write('/404.html', render('notfound', '/404.html', '', 'Page Not Found', 'Error 404', 'Page not found.'))

# CV redirects (/cv/, /resume)
redir = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Redirecting&hellip;</title>
<link rel="canonical" href="{SITE}{CV}"><meta http-equiv="refresh" content="0; url={CV}"><meta name="robots" content="noindex"></head>
<body><p><a href="{CV}">Click here if you are not redirected.</a></p><script>location.replace("{CV}")</script></body></html>
'''
for p in ['/cv/', '/resume/', '/resume.html']:
    write(p, redir)

# sitemap + robots
translate.build(ROOT, [p[1] for p in PAGES])
write('/sitemap.xml', translate.sitemap([p[1] for p in PAGES]))
write('/robots.txt', f'User-agent: *\nAllow: /\nSitemap: {SITE}/sitemap.xml\nSitemap: {SITE}/Q-Shield-Lab/sitemap.xml\nSitemap: {SITE}/QAI-Innovators-Lab/sitemap.xml\n')
print('built', len(PAGES), 'pages')
