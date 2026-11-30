"""ARSIAL (Regione Lazio), Serie storica agrometeo - daily values of the agrometeorological network since 2004
(Open Data Lazio, dati.lazio.it). Station id = station name as written in the CSV (e.g. 'ROMA Lanciani')."""
import csv, datetime as dt, io, json, os, time, urllib.request

SOURCE = dict(
    name='ARSIAL - Regione Lazio',
    licence='Creative Commons Attribuzione 4.0 (CC BY 4.0), as stated in the dataset metadata (license_id cc-by4)',
    licence_url='https://creativecommons.org/licenses/by/4.0/deed.it',
    licence_quote='riprodurre, distribuire, comunicare al pubblico, esporre in pubblico, rappresentare, eseguire e '
                  'recitare questo materiale con qualsiasi mezzo e formato per qualsiasi fine, anche commerciale.',
    attribution='ARSIAL (Regione Lazio), Serie storica agrometeo, Open Data Lazio (dati.lazio.it), CC BY 4.0',
    dataset_url='https://dati.lazio.it/dataset/serie-storica-agrometeo',
)
API = 'https://dati.lazio.it/api/3/action/package_show?id=serie-storica-agrometeo'
STATIONS_URL = ('https://dati.lazio.it/dataset/4f4194c2-8432-4f99-aab3-2b07da7df3fd/resource/'
                '1373f7a6-f208-40f0-8d0c-e41cf25d2599/download/anagraficastazioniagrometeoarsial.csv')
OK_FLAG = 'dato esatto'  # every other validity label is left out
VARS = {'TEMPARIA2M_MING': 'tn', 'TEMPARIA2M_MEDG': 'tm', 'TEMPARIA2M_MAXG': 'tx'}


def _get(url, path, tries=6):
    """Download url to path (the CKAN server often answers 500/502 for big files: retry)."""
    if os.path.exists(path) and os.path.getsize(path) > 2000:
        return path
    for i in range(tries):
        try:
            data = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'samen-climate/1.0'}), timeout=240).read()
            if len(data) > 2000 and not data.lstrip().startswith((b'<!DOCTYPE', b'<html')):
                with open(path, 'wb') as fh:
                    fh.write(data)
                return path
        except Exception:
            pass
        time.sleep(5 * (i + 1))
    return None


def _date(s):
    return dt.datetime.strptime(s.strip()[:10], '%d/%m/%Y').date()


def load(cache_dir, station_id):
    api = _get(API, os.path.join(cache_dir, 'package.json'))
    res = json.load(open(api, encoding='utf-8'))['result']['resources']
    tn, tm, tx = {}, {}, {}
    out = dict(tn=tn, tm=tm, tx=tx)
    for r in res:
        if r.get('format') != 'CSV' or 'Anno' not in r.get('name', ''):
            continue
        year = r['name'].split()[-1]
        p = _get(r['url'], os.path.join(cache_dir, f'agrometeo_{year}.csv'))
        if not p:
            continue  # server error for this year: the year is simply missing
        txt = open(p, 'rb').read().decode('cp1252', errors='replace')
        rows = csv.reader(io.StringIO(txt), delimiter=';')
        next(rows)
        for row in rows:
            if len(row) < 5 or row[0] != station_id or row[1] not in VARS or row[4].strip().lower() != OK_FLAG:
                continue
            try:
                out[VARS[row[1]]][_date(row[2])] = float(row[3].replace(',', '.'))
            except ValueError:
                continue
    for d, v in tx.items():  # daily mean missing: (Tmin+Tmax)/2
        if d not in tm and d in tn:
            tm[d] = (tn[d] + v) / 2
    elev = None
    a = _get(STATIONS_URL, os.path.join(cache_dir, 'anagrafica.csv'))
    if a:
        rows = csv.reader(io.StringIO(open(a, 'rb').read().decode('cp1252', errors='replace')), delimiter=';')
        h = next(rows)
        for row in rows:
            if len(row) > 6 and row[3] == station_id:
                try:
                    elev = float(row[6])
                except ValueError:
                    pass
    return tn, tm, dict(name=station_id, elevation_m=elev, url=SOURCE['dataset_url'])
