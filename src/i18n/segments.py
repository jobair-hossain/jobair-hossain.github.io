"""Splits the built English pages into translatable segments.

A segment is the inner HTML of the smallest block of text. Inline tags become
numbered markers: <1>text</1>, or <1/> for tags with no text (icons, line breaks).
"""
import re, copy
from bs4 import BeautifulSoup, NavigableString, Tag, Comment, Doctype
INLINE = {'a','strong','em','b','i','span','br','small','abbr','sup','sub','time','code','cite','q','u','svg','img','wbr'}
SKIP = {'script','style','svg','noscript','canvas','iframe'}
ATTRS = ('alt','title','aria-label','placeholder')
LETTER = re.compile(r'[A-Za-z]{2,}')

def norm(s): return re.sub(r'\s+', ' ', s).strip()
def direct_text(el):
    return any(isinstance(c, NavigableString) and not isinstance(c, Comment) and c.strip() for c in el.children)
def inline_only(el):
    return all(d.name in INLINE for d in el.find_all(True) if not d.find_parent('svg') )
def skipped(el):
    return any(p.name in SKIP or p.get('translate') == 'no' for p in [el, *el.parents] if isinstance(p, Tag))

def encode(el):
    """-> (marked-up string, list of inline tags in order)"""
    tags = []
    def walk(node):
        out = ''
        for c in node.children:
            if isinstance(c, Comment): continue
            if isinstance(c, NavigableString): out += str(c); continue
            tags.append(c); n = len(tags)
            if c.name in SKIP or not c.get_text(strip=True) or c.get('translate') == 'no':
                out += f'<{n}/>'
            else: out += f'<{n}>{walk(c)}</{n}>'
        return out
    return norm(walk(el)), tags

def decode(soup, el, text, tags):
    """Replace el's content by the translated string, reusing the original tags."""
    keep = [copy.copy(t) for t in tags]
    pos = 0; el.clear(); stack = [el]
    for m in re.finditer(r'<(/?)(\d+)(/?)>', text):
        if m.start() > pos: stack[-1].append(NavigableString(text[pos:m.start()]))
        pos = m.end()
        if m[1]: stack.pop()
        else:
            t = keep[int(m[2]) - 1]
            if m[3]: stack[-1].append(t)
            else: t.clear(); stack[-1].append(t); stack.append(t)
    if pos < len(text): stack[-1].append(NavigableString(text[pos:]))

def blocks(body):
    """Outermost elements that hold text directly and contain only inline tags."""
    found = []
    def walk(el):
        if el.name in SKIP or el.get('translate') == 'no': return
        if direct_text(el) and inline_only(el): found.append(el); return
        for c in list(el.children):
            if isinstance(c, Tag): walk(c)
            elif isinstance(c, NavigableString) and not isinstance(c, Comment) and LETTER.search(c):
                found.append(c)
    walk(body)
    return found

# ---- Splitting off arrows, numbers and icons, so "Projects →" and "Projects" share one translation.
PEEL = [
    re.compile(r'^(<\d+/> ?)(.+)$'),
    re.compile(r'^(<(\d+)>\d+</\2> )(.+)$'),
    re.compile(r'^(<1>20\d\d</1>)(.+)$'),   # year in the news list
]
PEEL_END = [re.compile(r'^(.+?)( <(\d+)/>)$'), re.compile(r'^(.+?)( [↗→])$'),
            re.compile(r'^(.+?)( \| Md Jobair Hossain Faruk, Ph\.D\.)$'), re.compile(r'^(.+?)( <(\d+)>\d+</\3>)$'),
            re.compile(r'^(Area)( \d)$'), re.compile(r'^(Fall|Spring)( \d{4})$'),
            re.compile(r'^(.+?)( \(\d{4}(?:–(?:\d{4}|Present))?\))$'), re.compile(r'^(.+?)(, \d{4}(?:–(?:\d{4}|Present))?)$')]
def peel(s):
    """-> (prefix, core, suffix)"""
    pre = suf = ''
    changed = True
    while changed:
        changed = False
        for r in PEEL:
            m = r.match(s)
            if m: pre += m.group(1); s = m.group(m.lastindex if m.lastindex != 2 or r is not PEEL[1] else 3); changed = True
        for r in PEEL_END:
            m = r.match(s)
            if m: suf = m.group(2) + suf; s = m.group(1); changed = True
    return pre, s, suf
