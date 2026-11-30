"""MeteoSwiss Open Government Data, SwissMetNet "ogd-smn" daily files (data.geo.admin.ch).
Station id = station abbreviation (e.g. BAS = Basel / Binningen). tre200dn = Tmin, tre200d0 = mean, tre200dx = Tmax
(2 m, UTC day). The OGD files carry no per-value quality flags (values are the checked climate series)."""
import csv, datetime as dt, os, urllib.request

SOURCE = dict(
    name='MeteoSchweiz',
    licence='Creative Commons Namensnennung 4.0 (CC BY 4.0), Open Government Data MeteoSchweiz',
    licence_url='https://opendatadocs.meteoswiss.ch/de/general/terms-of-use',
    licence_quote='die Daten in jedwedem Format oder Medium vervielfältigen und weiterverbreiten und zwar für '
                  'beliebige Zwecke, sogar kommerziell.',
    attribution='Quelle: MeteoSchweiz',
    dataset_url='https://data.geo.admin.ch/browser/index.html#/collections/ch.meteoschweiz.ogd-smn',
)
BASE = 'https://data.geo.admin.ch/ch.meteoschweiz.ogd-smn/'
FILES = ['{s}/ogd-smn_{s}_d_historical.csv', '{s}/ogd-smn_{s}_d_recent.csv']


def _fetch(url, path):
    if not os.path.exists(path):
        req = urllib.request.Request(url, headers={'User-Agent': 'samen-datenbank-climate-script'})
        with urllib.request.urlopen(req, timeout=180) as r, open(path + '.tmp', 'wb') as fh:
            fh.write(r.read())
        os.replace(path + '.tmp', path)
    return path


def _f(row, h, col):
    v = row[h[col]].strip() if col in h else ''
    return float(v) if v else None


def load(cache_dir, station_id):
    sid = station_id.lower()
    tmin, tavg = {}, {}
    for pattern in FILES:
        rel = pattern.format(s=sid)
        path = _fetch(BASE + rel, os.path.join(cache_dir, os.path.basename(rel)))
        with open(path, encoding='utf-8', errors='replace', newline='') as fh:
            r = csv.reader(fh, delimiter=';')
            h = {k.lstrip('﻿'): i for i, k in enumerate(next(r))}
            for row in r:
                if not row:
                    continue
                s = row[h['reference_timestamp']]
                d = dt.date(int(s[6:10]), int(s[3:5]), int(s[:2]))
                tn, tx, tm = _f(row, h, 'tre200dn'), _f(row, h, 'tre200dx'), _f(row, h, 'tre200d0')
                if tm is None and tn is not None and tx is not None:
                    tm = (tn + tx) / 2
                if tn is not None:
                    tmin[d] = tn
                if tm is not None:
                    tavg[d] = tm
    path = _fetch(BASE + 'ogd-smn_meta_stations.csv', os.path.join(cache_dir, 'ogd-smn_meta_stations.csv'))
    with open(path, encoding='latin-1', newline='') as fh:
        for row in csv.DictReader(fh, delimiter=';'):
            if row['station_abbr'].lower() == sid:
                return tmin, tavg, dict(name=row['station_name'], elevation_m=float(row['station_height_masl']),
                                        url=row['station_url_de'])
    return tmin, tavg, dict(name=station_id, elevation_m=None, url=SOURCE['dataset_url'])
