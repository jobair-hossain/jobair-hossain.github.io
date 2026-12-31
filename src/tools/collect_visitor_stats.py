"""Collects the anonymous visitor-location counts and writes them to one JSON file.

Run by the GitHub workflow .github/workflows/visitor-stats.yml every 3 hours.
Each visitor's browser adds 1 to a counter for its country, continent and US state on the free
Abacus counter service (see assets/js/visits.js). That service cannot list counters, so this script
reads every possible one and saves the non-zero counts. Reading also keeps the counters from expiring.
Usage: python3 src/tools/collect_visitor_stats.py visitor-stats.json
"""
import json, sys, time, threading, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone

API = 'https://abacus.jasoncameron.dev'
NS = 'jobair-hossain-faculty-site'          # must match data-ns on the visits.js script tag
COUNTRIES = ('AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ '
             'CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR '
             'GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP '
             'KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT '
             'MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW '
             'SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG '
             'UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW').split()
CONTINENTS = 'NA SA EU AS AF OC AN'.split()
STATES = ('AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR '
          'PA RI SC SD TN TX UT VT VA WA WV WI WY PR').split()
GAP = 0.36   # seconds between requests: the service allows 30 requests per 10 seconds
_lock, _next = threading.Lock(), [0.0]


def _pace():
    with _lock:
        now = time.monotonic()
        wait = max(0.0, _next[0] - now)
        _next[0] = max(now, _next[0]) + GAP
    time.sleep(wait)


def get(key):
    for attempt in range(6):
        _pace()
        try:
            req = urllib.request.Request(f'{API}/get/{NS}/{key}', headers={'User-Agent': 'visitor-stats-collector'})
            with urllib.request.urlopen(req, timeout=20) as r:
                return int(json.load(r).get('value', 0))
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return 0
            if e.code == 429:
                time.sleep(11)
                continue
            time.sleep(3)
        except Exception:
            time.sleep(3)
    raise RuntimeError(f'could not read {key}')


def collect(prefix, codes):
    with ThreadPoolExecutor(max_workers=6) as pool:
        counts = pool.map(lambda c: get(f'geo-{prefix}-{c}'), codes)
    out = {c: n for c, n in zip(codes, counts) if n > 0}
    return dict(sorted(out.items(), key=lambda kv: -kv[1]))


def main():
    path = sys.argv[1] if len(sys.argv) > 1 else 'visitor-stats.json'
    # Locations first and totals last, so the totals are never smaller than the location counts
    countries = collect('c', COUNTRIES)
    states = collect('s', STATES)
    continents = collect('k', CONTINENTS)
    stats = {
        'updated': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
        'countries': countries, 'states': states, 'continents': continents,
        'visitors': get('visitors'), 'pageviews': get('pageviews'),
    }
    with open(path, 'w') as f:
        json.dump(stats, f, indent=1)
    print(f"{len(stats['countries'])} countries, {len(stats['states'])} states, {stats['visitors']} visitors")


if __name__ == '__main__':
    main()
