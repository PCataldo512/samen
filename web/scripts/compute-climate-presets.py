#!/usr/bin/env python3
"""Compute climate presets (web/lib/climate-presets.json) from daily station data of open-data weather services.

Usage: python3 -I scripts/compute-climate-presets.py <cache-dir> [--write] [--only <preset-id>,...]
Each station names a loader module in scripts/climate_sources/ (see its __init__ for the interface). Downloads go
into <cache-dir>. Prints 1991-2020 statistics per station and the difference to the current JSON; with --write
it writes the JSON. Not part of the build. Method: see RULE below and data/arten/SCHEMA.md ("Climate model").
"""
import datetime as dt, importlib, json, math, os, statistics as st, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from climate_sources import drop_cold_spikes  # noqa: E402

Y0, Y1 = 1991, 2020
MIN_YEARS = 20          # full presets
MIN_YEARS_UNCERTAIN = 12  # allowed when a station is flagged uncertain=True ("weniger sicher" in the UI)
SAFE_THRESHOLD_C = 2.0  # last night with Tmin <= +2 °C at 2 m ~ last ground frost
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'lib', 'climate-presets.json')

RULE = (
    "Berechnet aus Tageswerten der Wetterstation (offene Daten der Wetterdienste, 1991-2020, nur Jahre mit "
    "ausreichender Datenabdeckung, mind. 20 Jahre; als 'weniger sicher' markierte Orte mind. 12 Jahre). letzter Frost (sicher) = Tag, nach dem in 9 von 10 Jahren keine Nacht mit Tmin <= +2 °C in 2 m Höhe "
    "mehr folgt. +2 °C in 2 m entspricht in klaren Nächten etwa 0 °C am Boden (Bodenfrost), daher ist das der "
    "Auspflanztermin für frostempfindliche Pflanzen. erster Frost = mittlerer erster Herbsttag mit Tmin <= 0 °C "
    "(Jahre ohne Herbstfrost zählen als 31.12.). Juli Ø = Mittel der Juli-Tagesmittel. Wintertief = Mittel der "
    "jährlichen Tiefstwerte; Zone = USDA-Winterhärtezone aus diesem Wert. Lokale Lagen (Senken, Hanglagen, Höhe) "
    "können um 1-3 Wochen abweichen."
)

# id, country (de), region, name, source module (scripts/climate_sources/<source>.py), station id, options
# options: uncertain=True allows MIN_YEARS_UNCERTAIN years; the preset is then shown as 'weniger sicher'.
# Every source used for --write must permit commercial use (the site may show ads); meteostat does not.
# fr-outre-foret: Preuschdorf (rural, 167 m). Wissembourg-PV has only 18 years and its nights are ~0.6 K
# warmer (town/slope), its last +2 °C night is up to ~2 weeks earlier than Preuschdorf in the same years.
# Tried and excluded in Meteostat: see git history (Dijon, Saint-Hubert, Elsenborn, Florennes, Twenthe, Chur, Linz,
# Klagenfurt, several Italian stations, Lille).
STATIONS = [
    ('de-hamburg', 'Deutschland', 'Norddeutschland', 'Hamburg', 'dwd', '01975', {}),
    ('de-berlin', 'Deutschland', 'Nordostdeutschland', 'Berlin', 'dwd', '00433', {}),
    ('de-koeln', 'Deutschland', 'Rheinland', 'Köln/Bonn', 'dwd', '02667', {}),
    ('de-erfurt', 'Deutschland', 'Thüringen', 'Erfurt', 'dwd', '01270', {}),
    ('de-frankfurt', 'Deutschland', 'Rhein-Main', 'Frankfurt am Main', 'dwd', '01420', {}),
    ('de-stuttgart', 'Deutschland', 'Württemberg', 'Stuttgart (Filder)', 'dwd', '04931', {}),
    ('de-oberrhein', 'Deutschland', 'Oberrhein', 'Freiburg im Breisgau', 'dwd', '01443', {}),
    ('de-muenchen', 'Deutschland', 'Südbayern', 'München', 'dwd', '03379', {}),
    ('fr-nordelsass', 'Frankreich', 'Elsass', 'Nordelsass (Strasbourg)', 'meteofrance', '67124001', {}),
    ('fr-outre-foret', 'Frankreich', 'Elsass', 'Nordelsass ländlich (Outre-Forêt)', 'meteofrance', '67379001', {}),
    ('fr-suedelsass', 'Frankreich', 'Elsass', 'Südelsass (Basel-Mulhouse)', 'meteofrance', '68297001', {}),
    ('fr-lothringen', 'Frankreich', 'Lothringen', 'Nancy', 'meteofrance', '54526001', {}),
    ('fr-paris', 'Frankreich', 'Île-de-France', 'Paris', 'meteofrance', '75114001', {}),
    ('fr-nantes', 'Frankreich', 'Westen', 'Nantes', 'meteofrance', '44020001', {}),
    ('fr-auvergne', 'Frankreich', 'Zentralmassiv', 'Clermont-Ferrand', 'meteofrance', '63113001', {}),
    ('fr-lyon', 'Frankreich', 'Rhône', 'Lyon', 'meteofrance', '69029001', {}),
    ('fr-bordeaux', 'Frankreich', 'Südwesten', 'Bordeaux', 'meteofrance', '33281001', {}),
    ('fr-toulouse', 'Frankreich', 'Südwesten', 'Toulouse', 'meteofrance', '31069001', {}),
    ('fr-marseille', 'Frankreich', 'Mittelmeer', 'Marseille', 'meteofrance', '13054001', {}),
    ('be-bruessel', 'Benelux', 'Belgien', 'Brüssel', 'kmi', '6447', {'uncertain': True}),
    ('nl-amsterdam', 'Benelux', 'Niederlande', 'Amsterdam', 'knmi', '240', {}),
    ('nl-debilt', 'Benelux', 'Niederlande', 'Utrecht (De Bilt)', 'knmi', '260', {}),
    ('nl-groningen', 'Benelux', 'Niederlande', 'Groningen', 'knmi', '280', {}),
    ('nl-maastricht', 'Benelux', 'Niederlande', 'Maastricht', 'knmi', '380', {}),
    ('lu-luxemburg', 'Benelux', 'Luxemburg', 'Luxemburg', 'meteolux', '06590', {}),
    ('ch-basel', 'Schweiz', 'Nordwestschweiz', 'Basel', 'meteoswiss', 'BAS', {}),
    ('ch-zuerich', 'Schweiz', 'Mittelland', 'Zürich', 'meteoswiss', 'SMA', {}),
    ('ch-payerne', 'Schweiz', 'Mittelland', 'Payerne (Broye)', 'meteoswiss', 'PAY', {}),
    ('ch-genf', 'Schweiz', 'Genferseegebiet', 'Genf', 'meteoswiss', 'GVE', {}),
    ('ch-sion', 'Schweiz', 'Wallis', 'Sion', 'meteoswiss', 'SIO', {}),
    ('ch-lugano', 'Schweiz', 'Tessin', 'Lugano', 'meteoswiss', 'LUG', {}),
    ('ch-chur', 'Schweiz', 'Graubünden', 'Chur', 'meteoswiss', 'CHU', {}),
    ('at-wien', 'Österreich', 'Osten', 'Wien', 'geosphere', '105', {}),
    ('at-salzburg', 'Österreich', 'Salzburg', 'Salzburg', 'geosphere', '131', {}),
    ('at-innsbruck', 'Österreich', 'Tirol', 'Innsbruck', 'geosphere', '39', {}),
    ('at-graz', 'Österreich', 'Steiermark', 'Graz', 'geosphere', '30', {}),
    ('at-klagenfurt', 'Österreich', 'Kärnten', 'Klagenfurt', 'geosphere', '48', {}),
    ('at-linz', 'Österreich', 'Oberösterreich', 'Linz', 'geosphere', '56', {}),
    ('it-verona', 'Italien', 'Venetien', 'Verona', 'meteostat', '16090', {}),
    ('it-rom', 'Italien', 'Latium', 'Rom', 'arsial', 'ROMA Lanciani', {'uncertain': True}),
    ('it-brindisi', 'Italien', 'Apulien', 'Brindisi', 'meteostat', '16320', {}),
    ('it-cagliari', 'Italien', 'Sardinien', 'Cagliari', 'meteostat', '16560', {}),
]


def days(a, b):
    return [a + dt.timedelta(i) for i in range((b - a).days + 1)]


def mmdd(doy):
    return (dt.date(2001, 1, 1) + dt.timedelta(int(round(doy)) - 1)).strftime('%m-%d')


def quantile(v, q):
    v = sorted(v)
    return v[min(len(v) - 1, int(math.ceil(q * len(v))) - 1)]


def usda_zone(t):
    x = (t + 51.1) / (10 * 5 / 9)
    n = int(math.floor(x)) + 1
    return f"{n}{'a' if x - math.floor(x) < 0.5 else 'b'}"


def stats(tmin, tavg):
    last0, last_safe, first0, absmin, july = [], [], [], [], []
    for y in range(Y0, Y1 + 1):
        spring = days(dt.date(y, 1, 1), dt.date(y, 6, 30))
        if sum(d in tmin for d in spring) >= 160 and all(sum(d in tmin for d in spring if d.month == m) >= 25 for m in (3, 4, 5)):
            f0 = [d for d in spring if tmin.get(d, 99) <= 0]
            f2 = [d for d in spring if tmin.get(d, 99) <= SAFE_THRESHOLD_C]
            last0.append(f0[-1].timetuple().tm_yday if f0 else 1)
            last_safe.append(f2[-1].timetuple().tm_yday if f2 else 1)
        autumn = days(dt.date(y, 7, 1), dt.date(y, 12, 31))
        if sum(d in tmin for d in autumn) >= 160 and all(sum(d in tmin for d in autumn if d.month == m) >= 25 for m in (10, 11, 12)):
            f0 = [d for d in autumn if tmin.get(d, 99) <= 0]
            first0.append(f0[0].timetuple().tm_yday if f0 else dt.date(y, 12, 31).timetuple().tm_yday)
        year = days(dt.date(y, 1, 1), dt.date(y, 12, 31))
        if sum(d in tmin for d in year) >= 335:
            absmin.append(min(tmin[d] for d in year if d in tmin))
        jv = [tavg[d] for d in days(dt.date(y, 7, 1), dt.date(y, 7, 31)) if d in tavg]
        if len(jv) >= 28:
            july.append(st.mean(jv))
    return dict(n_spring=len(last0), n_autumn=len(first0), n_july=len(july), n_absmin=len(absmin),
                mean_last=st.mean(last0) if last0 else None, safe_last=quantile(last_safe, 0.9) if last_safe else None,
                mean_first=st.mean(first0) if first0 else None,
                no_autumn_frost=sum(1 for v in first0 if v >= 365), july=st.mean(july) if july else None,
                absmin=st.mean(absmin) if absmin else None)


def main():
    cache = sys.argv[1]
    os.makedirs(cache, exist_ok=True)
    only = set(sys.argv[sys.argv.index('--only') + 1].split(',')) if '--only' in sys.argv else None
    try:
        old = {p['id']: p for p in json.load(open(OUT, encoding='utf-8'))['presets']}
    except Exception:
        old = {}
    presets, rejected, used = [], [], {}
    for pid, country, region, name, source, sid, opts in STATIONS:
        if only and pid not in only:
            if pid in old: presets.append(old[pid])
            continue
        mod = importlib.import_module(f'climate_sources.{source}')
        src_cache = os.path.join(cache, source)
        os.makedirs(src_cache, exist_ok=True)
        try:
            tmin, tavg, meta = mod.load(src_cache, sid)
        except Exception as e:
            rejected.append((pid, f'{type(e).__name__}: {e}')); continue
        drop_cold_spikes(tmin, SAFE_THRESHOLD_C)
        s = stats(tmin, tavg)
        years = min(s['n_spring'], s['n_autumn'], s['n_july'], s['n_absmin'])
        need = MIN_YEARS_UNCERTAIN if opts.get('uncertain') else MIN_YEARS
        ok = years >= need
        el = meta.get('elevation_m')
        el = None if el is None or el != el else round(el)
        f = lambda v: v and mmdd(v)
        o = old.get(pid, {})
        diff = ''
        if o and s['safe_last'] and s['mean_first']:
            dd = lambda a, b: (dt.date.fromisoformat('2001-' + a) - dt.date.fromisoformat('2001-' + b)).days
            diff = (f" | vs old: last {dd(mmdd(s['safe_last']), o['lastFrost']):+d}d first {dd(mmdd(s['mean_first']), o['firstFrost']):+d}d"
                    f" jul {s['july'] - o['july_mean_c']:+.1f} min {s['absmin'] - o['winter_min_c']:+.1f}")
        print(f"{'OK ' if ok else 'NO '} {pid:15} {source:11} {meta.get('name', sid)[:24]:24} {el}m n={s['n_spring']}/{s['n_autumn']}/{s['n_july']}/{s['n_absmin']} "
              f"safe={f(s['safe_last'])} first={f(s['mean_first'])} jul={s['july'] and round(s['july'], 1)} "
              f"min={s['absmin'] and round(s['absmin'], 1)}{diff}")
        if not ok:
            rejected.append((pid, f'zu wenig Datenjahre ({years})')); continue
        used[source] = mod.SOURCE
        note = f"Station {meta.get('name', sid)}" + (f" ({el} m)" if el is not None else '') + f", {years} Jahre {Y0}-{Y1}."
        if s['no_autumn_frost']:
            note += f" In {s['no_autumn_frost']} von {s['n_autumn']} Jahren kein Herbstfrost bis Jahresende."
        if years < MIN_YEARS:
            note += ' Weniger sicher: kürzere Datenreihe.'
        presets.append(dict(
            id=pid, country=country, region=region, name=name,
            station=f"{meta.get('name', sid)} ({mod.SOURCE['name']} {sid}" + (f", {el} m)" if el is not None else ')'),
            years=years, **({'uncertain': True} if years < MIN_YEARS else {}),
            mean_last_frost=mmdd(s['mean_last']), mean_first_frost=mmdd(s['mean_first']),
            lastFrost=mmdd(s['safe_last']), firstFrost=mmdd(s['mean_first']),
            july_mean_c=round(s['july'], 1), winter_min_c=round(s['absmin'], 1), zone=usda_zone(s['absmin']),
            note=note,
            sources={'Stationsdaten': [{'url': meta.get('url') or mod.SOURCE['dataset_url'], 'quote': ''}],
                     'Lizenz': [{'url': mod.SOURCE['licence_url'], 'quote': mod.SOURCE['licence_quote']}],
                     'Berechnung': [{'url': 'https://github.com/PCataldo512/samen/blob/main/web/scripts/compute-climate-presets.py', 'quote': ''}]},
        ))
    print('rejected:', rejected)
    if '--write' in sys.argv:
        bad = [k for k, v in used.items() if v.get('commercial') is False]
        if bad and '--allow-noncommercial' not in sys.argv:
            sys.exit(f'refusing to write: sources {bad} do not permit commercial use')
        if only:
            used.update({s['name']: s for s in json.load(open(OUT, encoding='utf-8'))['method'].get('sources', [])})
        out = dict(rule=RULE, method=dict(
            sources=[dict(name=v['name'], licence=v['licence'], licence_url=v['licence_url'], attribution=v['attribution'],
                          dataset_url=v['dataset_url']) for v in used.values()],
            period=f'{Y0}-{Y1}', safe_threshold_c=SAFE_THRESHOLD_C, safe_quantile=0.9,
            min_years=MIN_YEARS, min_years_uncertain=MIN_YEARS_UNCERTAIN), presets=presets)
        with open(OUT, 'w', encoding='utf-8') as fh:
            json.dump(out, fh, ensure_ascii=False, indent=2)
            fh.write('\n')
        print('wrote', OUT, len(presets), 'presets')


if __name__ == '__main__':
    main()
