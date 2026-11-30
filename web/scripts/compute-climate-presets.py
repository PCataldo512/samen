#!/usr/bin/env python3
"""Compute climate presets (web/lib/climate-presets.json) from Meteostat daily station data.

Usage: python3 scripts/compute-climate-presets.py <cache-dir> [--write]
Downloads https://bulk.meteostat.net/v2/daily/<station>.csv.gz into <cache-dir> (if missing),
computes 1991-2020 statistics per station and prints them; with --write it writes the JSON.
Not part of the build. Method: see RULE below and data/arten/SCHEMA.md ("Climate model").
"""
import csv, datetime as dt, gzip, json, math, os, statistics as st, sys, urllib.request

Y0, Y1 = 1991, 2020
MIN_YEARS = 20
SAFE_THRESHOLD_C = 2.0  # last night with Tmin <= +2 °C at 2 m ~ last ground frost
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'lib', 'climate-presets.json')

RULE = (
    "Berechnet aus Tageswerten der Wetterstation (Meteostat, 1991-2020, nur Jahre mit ausreichender Datenabdeckung, "
    "mind. 20 Jahre). letzter Frost (sicher) = Tag, nach dem in 9 von 10 Jahren keine Nacht mit Tmin <= +2 °C in 2 m Höhe "
    "mehr folgt. +2 °C in 2 m entspricht in klaren Nächten etwa 0 °C am Boden (Bodenfrost), daher ist das der "
    "Auspflanztermin für frostempfindliche Pflanzen. erster Frost = mittlerer erster Herbsttag mit Tmin <= 0 °C "
    "(Jahre ohne Herbstfrost zählen als 31.12.). Juli Ø = Mittel der Juli-Tagesmittel. Wintertief = Mittel der "
    "jährlichen Tiefstwerte; Zone = USDA-Winterhärtezone aus diesem Wert. Lokale Lagen (Senken, Hanglagen, Höhe) "
    "können um 1-3 Wochen abweichen."
)

# id, country (de), region, name, meteostat station
# Tried and excluded (fewer than MIN_YEARS usable years 1991-2020 in Meteostat): Dijon 07280, Saint-Hubert 06476,
# Elsenborn 06496, Florennes 06456, Twenthe 06290, Chur 06786, Linz 11010, Klagenfurt 11231, and Italian stations
# Bozen 16020, Mailand 16080/16066, Turin 16059, Treviso 16098, Brescia 16088, Bologna 16140, Florenz 16170,
# Perugia 16181, Neapel 16289, Bari 16270, Palermo 16405. Lille 07015 excluded: implausible late-June cold nights.
STATIONS = [
    ('de-hamburg', 'Deutschland', 'Norddeutschland', 'Hamburg', '10147'),
    ('de-berlin', 'Deutschland', 'Nordostdeutschland', 'Berlin', '10384'),
    ('de-koeln', 'Deutschland', 'Rheinland', 'Köln/Bonn', '10513'),
    ('de-erfurt', 'Deutschland', 'Thüringen', 'Erfurt', '10554'),
    ('de-frankfurt', 'Deutschland', 'Rhein-Main', 'Frankfurt am Main', '10637'),
    ('de-stuttgart', 'Deutschland', 'Württemberg', 'Stuttgart (Filder)', '10738'),
    ('de-oberrhein', 'Deutschland', 'Oberrhein', 'Freiburg im Breisgau', '10803'),
    ('de-muenchen', 'Deutschland', 'Südbayern', 'München', '10865'),
    ('fr-nordelsass', 'Frankreich', 'Elsass', 'Nordelsass (Strasbourg)', '07190'),
    ('fr-suedelsass', 'Frankreich', 'Elsass', 'Südelsass (Basel-Mulhouse)', '07299'),
    ('fr-lothringen', 'Frankreich', 'Lothringen', 'Nancy', '07180'),
    ('fr-paris', 'Frankreich', 'Île-de-France', 'Paris', '07156'),
    ('fr-nantes', 'Frankreich', 'Westen', 'Nantes', '07222'),
    ('fr-auvergne', 'Frankreich', 'Zentralmassiv', 'Clermont-Ferrand', '07460'),
    ('fr-lyon', 'Frankreich', 'Rhône', 'Lyon', '07480'),
    ('fr-bordeaux', 'Frankreich', 'Südwesten', 'Bordeaux', '07510'),
    ('fr-toulouse', 'Frankreich', 'Südwesten', 'Toulouse', '07630'),
    ('fr-marseille', 'Frankreich', 'Mittelmeer', 'Marseille', '07650'),
    ('be-bruessel', 'Benelux', 'Belgien', 'Brüssel', '06451'),
    ('nl-amsterdam', 'Benelux', 'Niederlande', 'Amsterdam', '06240'),
    ('nl-debilt', 'Benelux', 'Niederlande', 'Utrecht (De Bilt)', '06260'),
    ('nl-groningen', 'Benelux', 'Niederlande', 'Groningen', '06280'),
    ('nl-maastricht', 'Benelux', 'Niederlande', 'Maastricht', '06380'),
    ('lu-luxemburg', 'Benelux', 'Luxemburg', 'Luxemburg', '06590'),
    ('ch-basel', 'Schweiz', 'Nordwestschweiz', 'Basel', '06601'),
    ('ch-zuerich', 'Schweiz', 'Mittelland', 'Zürich', '06660'),
    ('ch-payerne', 'Schweiz', 'Mittelland', 'Payerne (Broye)', '06610'),
    ('ch-genf', 'Schweiz', 'Genferseegebiet', 'Genf', '06700'),
    ('ch-sion', 'Schweiz', 'Wallis', 'Sion', '06720'),
    ('ch-lugano', 'Schweiz', 'Tessin', 'Lugano', '06770'),
    ('at-wien', 'Österreich', 'Osten', 'Wien', '11035'),
    ('at-salzburg', 'Österreich', 'Salzburg', 'Salzburg', '11150'),
    ('at-innsbruck', 'Österreich', 'Tirol', 'Innsbruck', '11120'),
    ('at-graz', 'Österreich', 'Steiermark', 'Graz', '11240'),
    ('it-verona', 'Italien', 'Venetien', 'Verona', '16090'),
    ('it-rom', 'Italien', 'Latium', 'Rom', '16239'),
    ('it-brindisi', 'Italien', 'Apulien', 'Brindisi', '16320'),
    ('it-cagliari', 'Italien', 'Sardinien', 'Cagliari', '16560'),
]


def load(cache, sid):
    path = os.path.join(cache, f'{sid}.csv.gz')
    if not os.path.exists(path):
        try:
            urllib.request.urlretrieve(f'https://bulk.meteostat.net/v2/daily/{sid}.csv.gz', path)
        except Exception as e:
            return None, str(e)
    tmin, tavg = {}, {}
    for r in csv.reader(gzip.open(path, 'rt')):
        y = int(r[0][:4])
        if Y0 <= y <= Y1:
            d = dt.date.fromisoformat(r[0])
            if r[2] != '': tmin[d] = float(r[2])
            if r[1] != '': tavg[d] = float(r[1])
    # Drop isolated cold spikes (Meteostat gap-fill artefacts, e.g. "1.0" in late June): a night is kept
    # only if a neighbouring day is within 6 K of it or missing.
    for d, v in list(tmin.items()):
        if v <= SAFE_THRESHOLD_C:
            nb = [tmin.get(d + dt.timedelta(k)) for k in (-1, 1)]
            if all(x is not None and x > v + 6 for x in nb):
                del tmin[d]
    return (tmin, tavg), None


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
    meta = {s['id']: s for s in json.load(gzip.open(os.path.join(cache, 'stations.json.gz')))} if os.path.exists(os.path.join(cache, 'stations.json.gz')) else {}
    presets, rejected = [], []
    for pid, country, region, name, sid in STATIONS:
        data, err = load(cache, sid)
        if err:
            rejected.append((pid, err)); continue
        s = stats(*data)
        ok = min(s['n_spring'], s['n_autumn'], s['n_july'], s['n_absmin']) >= MIN_YEARS
        el = (meta.get(sid, {}).get('location') or {}).get('elevation')
        sname = (meta.get(sid, {}).get('name') or {}).get('en', sid)
        print(f"{'OK ' if ok else 'NO '} {pid:15} {sname[:24]:24} {el}m n={s['n_spring']}/{s['n_autumn']}/{s['n_july']}/{s['n_absmin']} "
              f"mean_last={s['mean_last'] and mmdd(s['mean_last'])} safe={s['safe_last'] and mmdd(s['safe_last'])} "
              f"first={s['mean_first'] and mmdd(s['mean_first'])} jul={s['july'] and round(s['july'], 1)} min={s['absmin'] and round(s['absmin'], 1)}")
        if not ok:
            rejected.append((pid, 'zu wenig Datenjahre')); continue
        url = f'https://meteostat.net/de/station/{sid}'
        note = f"Station {sname} ({el} m), {min(s['n_spring'], s['n_autumn'])} Jahre 1991-2020."
        if s['no_autumn_frost']:
            note += f" In {s['no_autumn_frost']} von {s['n_autumn']} Jahren kein Herbstfrost bis Jahresende."
        presets.append(dict(
            id=pid, country=country, region=region, name=name,
            station=f"{sname} (Meteostat {sid}, {el} m)",
            mean_last_frost=mmdd(s['mean_last']), mean_first_frost=mmdd(s['mean_first']),
            lastFrost=mmdd(s['safe_last']), firstFrost=mmdd(s['mean_first']),
            july_mean_c=round(s['july'], 1), winter_min_c=round(s['absmin'], 1), zone=usda_zone(s['absmin']),
            note=note,
            sources={'Stationsdaten': [{'url': url, 'quote': ''}],
                     'Berechnung': [{'url': 'https://github.com/PCataldo512/samen/blob/main/web/scripts/compute-climate-presets.py', 'quote': ''}]},
        ))
    print('rejected:', rejected)
    if '--write' in sys.argv:
        out = dict(rule=RULE, method=dict(source='Meteostat daily (bulk.meteostat.net), Lizenz CC BY-NC 4.0', period=f'{Y0}-{Y1}',
                                         safe_threshold_c=SAFE_THRESHOLD_C, safe_quantile=0.9, min_years=MIN_YEARS),
                   presets=presets)
        with open(OUT, 'w', encoding='utf-8') as f:
            json.dump(out, f, ensure_ascii=False, indent=2)
            f.write('\n')
        print('wrote', OUT, len(presets), 'presets')


if __name__ == '__main__':
    main()
