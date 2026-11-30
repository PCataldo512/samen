"""Meteostat bulk daily data. Licence CC BY-NC 4.0: NOT allowed for presets published on a site with ads.
Kept only for comparison runs (compute-climate-presets.py refuses --write while a preset uses it)."""
import csv, datetime as dt, gzip, os, urllib.request

SOURCE = dict(
    name='Meteostat', licence='CC BY-NC 4.0', licence_url='https://dev.meteostat.net/terms.html',
    licence_quote='', attribution='Meteostat', dataset_url='https://meteostat.net', commercial=False,
)


def load(cache_dir, station_id):
    path = os.path.join(cache_dir, f'{station_id}.csv.gz')
    if not os.path.exists(path):
        urllib.request.urlretrieve(f'https://bulk.meteostat.net/v2/daily/{station_id}.csv.gz', path)
    tmin, tavg = {}, {}
    for r in csv.reader(gzip.open(path, 'rt')):
        d = dt.date.fromisoformat(r[0])
        if r[2] != '': tmin[d] = float(r[2])
        if r[1] != '': tavg[d] = float(r[1])
    return tmin, tavg, dict(name=station_id, elevation_m=None, url=f'https://meteostat.net/de/station/{station_id}')
