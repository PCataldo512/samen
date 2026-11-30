"""RMI/KMI/IRM (Royal Meteorological Institute of Belgium), open data platform opendata.meteo.be, WFS layer
aws:aws_1day (daily values of the automatic weather stations; temp_min/temp_avg/temp_max in °C, UTC day).
Station id = AWS code (6447 = Uccle). The AWS series of Uccle starts 2003-12 (no 1991-2003 data on the platform).
Values whose qc_flags say validated=false for the variable are left out (KMI's own validation flag)."""
import datetime as dt, json, os, urllib.parse, urllib.request

SOURCE = dict(
    name='KMI/IRM (RMI)',
    licence='RMI open data terms (re-use with source reference); high-value datasets CC BY 4.0',
    licence_url='https://opendata.meteo.be',
    licence_quote='All content published on the open data platform of the Royal Meteorological Institute of Belgium (RMI), '
                  'are protected by law, remain the intellectual property of the RMI and may be re-used, distributed or '
                  'presented publicly, midst the user explicitly refers to the RMI as the official source of the raw data.',
    attribution='Royal Meteorological Institute of Belgium (RMI/KMI/IRM), opendata.meteo.be, AWS daily data',
    dataset_url='https://opendata.meteo.be',
)
WFS = 'https://opendata.meteo.be/geoserver/wfs'
PAGE = 4000
REQUIRE_VALIDATED = True


def _fetch(path, code):
    feats, start = [], 0
    while True:
        q = dict(service='WFS', version='2.0.0', outputFormat='application/json', request='GetFeature',
                 typeNames='aws:aws_1day', cql_filter=f'code={int(code)}', sortBy='timestamp',
                 propertyName='timestamp,temp_min,temp_avg,temp_max,qc_flags', count=PAGE, startIndex=start)
        with urllib.request.urlopen(WFS + '?' + urllib.parse.urlencode(q), timeout=180) as r:
            page = json.load(r)['features']
        feats += [f['properties'] for f in page]
        if len(page) < PAGE:
            break
        start += PAGE
    with open(path, 'w') as fh:
        json.dump(feats, fh)


def load(cache_dir, station_id):
    path = os.path.join(cache_dir, f'aws_1day_{station_id}.json')
    if not os.path.exists(path):
        _fetch(path, station_id)
    tmin, tavg = {}, {}
    for p in json.load(open(path)):
        d = dt.date.fromisoformat(p['timestamp'][:10])
        try:
            ok = json.loads(p['qc_flags'])['validated']
        except Exception:
            ok = {}
        good = lambda k: p.get(k.lower()) is not None and (ok.get(k, False) or not REQUIRE_VALIDATED)
        if good('TEMP_MIN'):
            tmin[d] = p['temp_min']
        if good('TEMP_AVG'):
            tavg[d] = p['temp_avg']
        elif good('TEMP_MIN') and good('TEMP_MAX'):
            tavg[d] = (p['temp_min'] + p['temp_max']) / 2
    return tmin, tavg, dict(name='Uccle (AWS)', elevation_m=100.6, url=SOURCE['dataset_url'])
