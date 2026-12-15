"""Seminar-style feature icons: gold line art (80x80) drawn on a purple tile.

Classes inside the art:  d = outline drawn in when scrolled into view (needs pathLength="1"),
soft = faint detail, fill = solid, fx-* = continuous micro-animation (see site.css).
"""
D = 'class="d" pathLength="1"'
ART = {
 'shield': f'''<path {D} d="M40 6C50 14 62 17 69 17V41C69 58 55 69 40 75C25 69 11 58 11 41V17C18 17 30 14 40 6Z"/>
  <g class="fx-bob"><rect x="30" y="37" width="20" height="20" rx="3"/><path d="M33 37V30a7 7 0 0 1 14 0v7"/><circle class="fill fx-blink" cx="40" cy="47" r="2.2"/></g>
  <path class="fx-scan soft" d="M20 40H60"/>''',
 'health': f'''<path {D} d="M40 68C20 55 9 43 9 29A15 15 0 0 1 40 22A15 15 0 0 1 71 29C71 43 60 55 40 68Z"/>
  <path class="soft" d="M15 42H28L33 32L40 52L46 36L50 42H65"/>
  <path class="fx-trace" pathLength="1" stroke-width="2.4" d="M15 42H28L33 32L40 52L46 36L50 42H65"/>''',
 'atom': f'''<g class="fx-spin"><ellipse {D} cx="40" cy="40" rx="31" ry="12"/><ellipse {D} cx="40" cy="40" rx="31" ry="12" transform="rotate(60 40 40)"/>
  <ellipse {D} cx="40" cy="40" rx="31" ry="12" transform="rotate(120 40 40)"/><circle class="fill" cx="71" cy="40" r="3"/>
  <circle class="fill" cx="24.5" cy="66.8" r="2.4"/></g><circle class="fill fx-pulse" cx="40" cy="40" r="5"/>''',
 'qubit': f'''<circle {D} cx="40" cy="40" r="30"/><ellipse class="soft" cx="40" cy="40" rx="30" ry="10"/>
  <path class="soft" d="M40 10V70" stroke-dasharray="2 4"/>
  <g class="fx-spin"><path d="M40 40L56 22"/><circle class="fill" cx="56" cy="22" r="3.6"/></g><circle class="fill" cx="40" cy="40" r="2.4"/>''',
 'code': f'''<rect {D} x="8" y="14" width="64" height="52" rx="6"/><path d="M8 25H72"/>
  <circle class="fill" cx="15" cy="19.5" r="1.6"/><circle class="fill" cx="21" cy="19.5" r="1.6"/><circle class="fill" cx="27" cy="19.5" r="1.6"/>
  <path d="M30 36L21 45L30 54M50 36L59 45L50 54"/><path class="fx-blink" d="M44 34L36 56"/>''',
 'university': f'''<path {D} d="M8 30L40 13L72 30Z"/><path d="M12 66H68M8 72H72M14 34H66M18 38V62M30 38V62M50 38V62M62 38V62"/>
  <circle class="fill fx-blink" cx="40" cy="24" r="2.5"/>
  <g class="fx-swing" style="--ox:40px;--oy:13px"><path d="M40 13V3L49 6L40 9"/></g>''',
 'book': f'''<path {D} d="M40 22C32 16 20 15 9 17V62C20 60 32 61 40 67C48 61 60 60 71 62V17C60 15 48 16 40 22Z"/>
  <path d="M40 22V67"/><path class="soft" d="M17 28H31M17 36H31M17 44H28M49 28H63M49 36H63M49 44H60"/>
  <path class="fill fx-pulse" style="--ox:64px;--oy:8px" d="M64 1L65.6 6.4L71 8L65.6 9.6L64 15L62.4 9.6L57 8L62.4 6.4Z"/>''',
 'network': f'''<circle {D} cx="15" cy="19" r="6"/><circle {D} cx="15" cy="59" r="6"/><circle {D} cx="40" cy="28" r="6"/><circle {D} cx="40" cy="52" r="6"/>
  <circle class="fx-pulse" style="--ox:65px;--oy:40px" cx="65" cy="40" r="6"/>
  <path class="fx-dash" d="M21 19L34 28M21 19L34 52M21 59L34 28M21 59L34 52M46 28L59 40M46 52L59 40"/>''',
 'grant': f'''<path {D} d="M18 8H50L62 20V72H18Z"/><path d="M50 8V20H62"/><path class="soft" d="M26 30H50M26 38H54M26 46H40"/>
  <g class="fx-swing" style="--ox:54px;--oy:58px"><circle cx="54" cy="58" r="12" fill="#3f2460"/>
  <path d="M57.5 53.5C56.5 52.5 55.3 52 54 52C51.8 52 50.5 53.2 50.5 54.8C50.5 58.5 57.5 57 57.5 61C57.5 62.7 56 64 54 64C52.4 64 51 63.3 50 62M54 49.5V52M54 64V66.5"/></g>''',
 'medal': f'''<path d="M28 6L35 31M52 6L45 31"/><circle {D} cx="40" cy="50" r="20"/><circle class="soft" cx="40" cy="50" r="14"/>
  <path class="fill fx-pulse" style="--ox:40px;--oy:50px" d="M40 41L42.6 46.4L48.5 47.2L44.2 51.3L45.3 57.2L40 54.4L34.7 57.2L35.8 51.3L31.5 47.2L37.4 46.4Z"/>''',
 'trophy': f'''<path {D} d="M24 10H56V30C56 40 49 47 40 47C31 47 24 40 24 30Z"/>
  <path d="M24 16H13C13 27 18 32 25 33M56 16H67C67 27 62 32 55 33M40 47V58M28 70H52M31 70L33 58H47L49 70"/>
  <path class="fill fx-blink" d="M40 18L42 23L47 23.5L43.2 26.8L44.4 31.8L40 29.2L35.6 31.8L36.8 26.8L33 23.5L38 23Z"/>''',
 'podium': f'''<path {D} d="M8 70V50H28V70M28 70V36H52V70M52 70V56H72V70"/><path d="M4 70H76M38 47L41 44V60"/>
  <g class="fx-swing" style="--ox:40px;--oy:32px"><path d="M40 32V8"/><path d="M40 8L55 13L40 18"/></g>''',
 'mic': f'''<rect {D} x="30" y="8" width="20" height="36" rx="10"/><path d="M22 34C22 45 30 52 40 52C50 52 58 45 58 34M40 52V64M30 70H50"/>
  <path class="fx-blink" d="M64 26C67 30 67 38 64 42M16 26C13 30 13 38 16 42"/><path class="fx-blink fx-d2" d="M70 20C75 28 75 40 70 48M10 20C5 28 5 40 10 48"/>''',
 'clipboard': f'''<rect {D} x="14" y="12" width="52" height="62" rx="6"/><rect x="28" y="6" width="24" height="12" rx="3" fill="#3f2460"/>
  <path d="M24 34L28 38L35 30M24 50L28 54L35 46"/><path class="soft" d="M42 35H56M42 51H56M42 65H56"/><path class="fx-blink" d="M24 64L28 68L35 60"/>''',
 'growth': f'''<path d="M10 72H72"/><path {D} d="M16 72V54H26V72M34 72V44H44V72M52 72V34H62V72"/>
  <path class="soft" d="M12 44L30 30L42 36L64 14"/><path class="fx-trace" pathLength="1" stroke-width="2.4" d="M12 44L30 30L42 36L64 14"/><path d="M54 13H65V24"/>''',
 'summit': f'''<path {D} d="M6 72L30 36L42 52L52 40L74 72Z"/><path d="M30 36V8"/><path class="soft" d="M24 45L30 49L36 44"/>
  <g class="fx-swing" style="--ox:30px;--oy:8px"><path d="M30 8L48 13L30 19"/></g>''',
 'idcard': f'''<rect {D} x="6" y="16" width="68" height="48" rx="6"/><circle cx="25" cy="36" r="7"/>
  <path d="M14 54C15 47 20 44 25 44C30 44 35 47 36 54"/><path class="soft" d="M44 32H64M44 40H64M44 48H56"/><circle class="fill fx-blink" cx="65" cy="24" r="2.4"/>''',
 'journal': f'''<path {D} d="M16 10H60A4 4 0 0 1 64 14V70H20A4 4 0 0 1 16 66Z"/><path d="M16 62A4 4 0 0 1 20 58H64"/>
  <path class="soft" d="M26 24H44M26 32H44M26 40H38"/><path class="fx-bob" d="M50 10V26L54 22.5L58 26V10"/>''',
 'screen': f'''<rect {D} x="8" y="10" width="64" height="40" rx="4"/><path d="M40 50V62M28 72L40 62L52 72"/>
  <path class="soft" d="M16 40L28 30L38 36L52 22L64 28"/><path class="fx-trace" pathLength="1" stroke-width="2.4" d="M16 40L28 30L38 36L52 22L64 28"/>''',
 'shelf': f'''<path {D} d="M10 70V20H22V70M22 70V12H36V70"/><path d="M6 72H74"/><path class="soft" d="M13 30H19M25 22H33"/>
  <g class="fx-swing" style="--ox:44px;--oy:70px"><path d="M42 70L49 18L61 20L54 72Z"/></g>''',
 'cap': f'''<path {D} d="M4 30L40 14L76 30L40 46Z"/><path d="M18 37V54C18 60 29 65 40 65C51 65 62 60 62 54V37"/>
  <g class="fx-swing" style="--ox:70px;--oy:32px"><path d="M70 32V52"/><circle class="fill" cx="70" cy="55" r="3"/></g>''',
 'hourglass': f'''<path {D} d="M20 8H60M20 72H60M24 8C24 28 36 34 36 40C36 46 24 52 24 72M56 8C56 28 44 34 44 40C44 46 56 52 56 72"/>
  <path class="fill soft" d="M30 67C32 59 38 57 40 51C42 57 48 59 50 67Z"/><path class="fill" d="M30 20H50C48 26 43 29 40 32C37 29 32 26 30 20Z"/>
  <path class="fx-dash" d="M40 40V58"/>''',
 'spark': f'''<path {D} d="M28 54C28 46 20 42 20 30A20 20 0 0 1 60 30C60 42 52 46 52 54Z"/><path d="M30 62H50M33 70H47"/>
  <path class="soft" d="M34 44L40 34L46 44"/><path class="fx-blink" d="M40 0V3M8 30H3M77 30H72M14 6L17 9M66 6L63 9"/>''',
 'news': f'''<path {D} d="M10 14H60V66H18A8 8 0 0 1 10 58Z"/><path d="M60 26H70V58A8 8 0 0 1 62 66H18"/>
  <rect x="18" y="22" width="18" height="14" rx="2"/><path class="soft" d="M42 24H52M42 32H52M18 44H52M18 52H52"/>
  <path class="fx-blink" d="M65 34V50"/>''',
 'people': f'''<circle {D} cx="40" cy="24" r="10"/><path d="M22 62C22 48 30 40 40 40C50 40 58 48 58 62"/>
  <g class="fx-bob"><circle cx="15" cy="32" r="7"/><path d="M4 60C4 50 9 45 15 45C18 45 20 46 22 48"/></g>
  <g class="fx-bob fx-d2"><circle cx="65" cy="32" r="7"/><path d="M76 60C76 50 71 45 65 45C62 45 60 46 58 48"/></g>''',
}

def tile(name, size=''):
    cls = 'qt' + (f' qt-{size}' if size else '')
    return f'<span class="{cls}" aria-hidden="true"><svg viewBox="0 0 80 80">{ART[name]}</svg></span>'

# old sprite icon name -> feature art, for area/panel tiles
SPRITE_TO_ART = {'building': 'university', 'shield': 'shield', 'pulse': 'health', 'atom': 'atom',
                 'code': 'code', 'book': 'book', 'users': 'network'}
# section id -> art for the tile beside each inner-page heading
SECTION_ART = {
 'interests': 'qubit', 'grants': 'grant', 'fellowships': 'medal', 'awards-and-honors': 'trophy',
 'competitions-and-research-showcases': 'podium', 'invited-talks-and-presentations': 'mic',
 'professional-service-and-technical-committees': 'clipboard', 'professional-development': 'growth',
 'leadership-and-outreach': 'summit', 'professional-memberships': 'idcard', 'journal-articles': 'journal',
 'conference-papers': 'screen', 'book-chapter': 'shelf', 'undergraduate-student-publications': 'cap',
 'under-review-in-progress': 'hourglass', 'educational-contributions': 'spark', 'current-students': 'people',
 'past-students': 'cap', 'media-coverage': 'news',
}
