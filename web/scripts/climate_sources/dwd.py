"""Deutscher Wetterdienst (DWD), Climate Data Center, Tageswerte KL (historical), per station.
Station id = DWD STATIONS_ID (5 digits). Columns used: TNK (daily minimum at 2 m), TMK (daily mean), TXK (daily maximum);
-999 = missing."""
import datetime as dt, io, os, re, urllib.request, zipfile

SOURCE = dict(
    name='Deutscher Wetterdienst',
    licence='Creative Commons BY 4.0 (CC BY 4.0)',
    licence_url='https://www.dwd.de/copyright',
    licence_quote='Alle frei zugänglichen Geodaten und Geodatendienste sowie die als hochwertige Datensätze / high value datasets '
                  '( HVD ) festgelegten Leistungen des DWD dürfen unter den Bedingungen der Lizenz Creative Commons BY 4.0 '
                  '( CC BY 4.0 ) unter Beigabe eines Quellenvermerks weiterverwendet werden.',
    attribution='Quelle: Deutscher Wetterdienst, Climate Data Center (CDC), Tägliche Stationsmessungen, Version historical; '
                'Lizenz CC BY 4.0; Daten ausgewertet und umgerechnet',
    dataset_url='https://opendata.dwd.de/climate_environment/CDC/observations_germany/climate/daily/kl/historical/',
)
BASE = SOURCE['dataset_url']
STATION_LIST = 'KL_Tageswerte_Beschreibung_Stationen.txt'


def _get(url, path):
    if not os.path.exists(path):
        urllib.request.urlretrieve(url, path)
    return path


def _num(s):
    v = float(s)
    return None if v <= -999 else v


def load(cache_dir, station_id):
    sid = station_id.zfill(5)
    listing = os.path.join(cache_dir, 'index_historical.html')
    if not os.path.exists(listing):
        urllib.request.urlretrieve(BASE, listing)
    html = open(listing, encoding='utf-8', errors='replace').read()
    m = re.search(rf'tageswerte_KL_{sid}_\d{{8}}_\d{{8}}_hist\.zip', html)
    if not m:
        raise LookupError(f'no DWD historical file for station {sid}')
    zpath = _get(BASE + m.group(0), os.path.join(cache_dir, m.group(0)))
    meta = dict(name=sid, elevation_m=None, url=SOURCE['dataset_url'])
    sl = _get(BASE + STATION_LIST, os.path.join(cache_dir, STATION_LIST))
    for line in open(sl, encoding='latin-1'):
        if line.startswith(sid):
            p = line.split()
            meta['elevation_m'] = float(p[3])
            meta['name'] = line[61:102].strip()  # fixed-width column Stationsname
    tmin, tavg = {}, {}
    with zipfile.ZipFile(zpath) as z:
        name = [n for n in z.namelist() if n.startswith('produkt_klima_tag')][0]
        lines = io.TextIOWrapper(z.open(name), encoding='latin-1')
        h = {k.strip(): i for i, k in enumerate(next(lines).strip().split(';'))}
        for line in lines:
            row = line.strip().split(';')
            if len(row) < len(h) - 1:
                continue
            s = row[h['MESS_DATUM']].strip()
            d = dt.date(int(s[:4]), int(s[4:6]), int(s[6:8]))
            tn, tm, tx = (_num(row[h[c]]) for c in ('TNK', 'TMK', 'TXK'))
            if tm is None and tn is not None and tx is not None:
                tm = (tn + tx) / 2
            if tn is not None:
                tmin[d] = tn
            if tm is not None:
                tavg[d] = tm
    return tmin, tavg, meta
