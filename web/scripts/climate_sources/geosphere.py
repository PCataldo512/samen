"""GeoSphere Austria Data Hub, Stationsdaten-v2 (1 d), dataset klima-v2-1d (REST API, no key needed).
Station id = GeoSphere station id (e.g. 105 = Wien Hohe Warte). Day = 18:10 UTC previous day - 18:00 UTC."""
import datetime as dt, json, os, urllib.request

SOURCE = dict(
    name='GeoSphere Austria',
    licence='Creative Commons Namensnennung 4.0 International (CC BY 4.0)',
    licence_url='https://creativecommons.org/licenses/by/4.0/deed.de',
    licence_quote='für beliebige Zwecke, sogar kommerziell.',
    attribution='GeoSphere Austria, Stationsdaten-v2 (1 d), CC BY 4.0, https://doi.org/10.60669/gs6w-jd70',
    dataset_url='https://data.hub.geosphere.at/dataset/klima-v2-1d',
)
API = 'https://dataset.api.hub.geosphere.at/v1/station/historical/klima-v2-1d'
GOOD_FLAGS = {10, 11, 12, 20, 21, 22}  # 0 = ungeprüft, None = undefiniert are left out
PERIODS = [(1991, 2000), (2001, 2010), (2011, 2020)]


def _get(url, path):
    if not os.path.exists(path):
        req = urllib.request.Request(url, headers={'User-Agent': 'samen-datenbank-climate-script'})
        with urllib.request.urlopen(req, timeout=120) as r, open(path + '.tmp', 'wb') as fh:
            fh.write(r.read())
        os.replace(path + '.tmp', path)
    with open(path, encoding='utf-8') as fh:
        return json.load(fh)


def load(cache_dir, station_id):
    tmin, tavg, tmax_d = {}, {}, {}
    for a, b in PERIODS:
        path = os.path.join(cache_dir, f'klima-v2-1d_{station_id}_{a}-{b}.json')
        url = (f'{API}?parameters=tlmin,tlmin_flag,tlmax,tlmax_flag,tl_mittel,tl_mittel_flag&station_ids={station_id}'
               f'&start={a}-01-01&end={b}-12-31')
        j = _get(url, path)
        p = j['features'][0]['properties']['parameters']
        for i, ts in enumerate(j['timestamps']):
            d = dt.date.fromisoformat(ts[:10])
            def val(k):
                v = p[k]['data'][i]
                return v if v is not None and p[k + '_flag']['data'][i] in GOOD_FLAGS else None
            tn, tx, tm = val('tlmin'), val('tlmax'), val('tl_mittel')
            if tm is None and tn is not None and tx is not None:
                tm = (tn + tx) / 2
            if tn is not None:
                tmin[d] = tn
            if tm is not None:
                tavg[d] = tm
    meta_path = os.path.join(cache_dir, 'klima-v2-1d_metadata.json')
    m = _get(API + '/metadata', meta_path)
    st = next(s for s in m['stations'] if str(s['id']) == str(station_id))
    return tmin, tavg, dict(name=st['name'], elevation_m=float(st['altitude']), url=SOURCE['dataset_url'])
