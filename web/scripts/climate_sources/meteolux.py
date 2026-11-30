"""MeteoLux (Luxembourg), Daily meteorological parameters, Luxembourg/Findel Airport (WMO 06590), data.public.lu.
Only DXT/DNT (daily max/min at 2 m, UTC day) are published, so the daily mean is (Tmin+Tmax)/2.
Station id: '06590' (the only station)."""
import csv, datetime as dt, io, json, os, urllib.request

SOURCE = dict(
    name='MeteoLux',
    licence='Creative Commons Zero (CC0 1.0), data.public.lu',
    licence_url='https://data.public.lu/en/pages/legal-notice/',
    licence_quote='Unless otherwise stated, all content of this site is available under Creative Commons CC0 license.',
    attribution='MeteoLux, Daily meteorological parameters - Luxembourg/Findel Airport (data.public.lu)',
    dataset_url='https://data.public.lu/fr/datasets/daily-meteorological-parameters-luxembourg-findel-airport-wmo-id-06590/',
)
API = 'https://data.public.lu/api/1/datasets/5b210b8ba30b1b136a5cdc08/'


def load(cache_dir, station_id):
    path = os.path.join(cache_dir, 'meteolux-dailyparams-06590.csv')
    if not os.path.exists(path):
        res = json.load(urllib.request.urlopen(API))['resources'][0]
        urllib.request.urlretrieve(res['url'], path)
    tmin, tavg = {}, {}
    with open(path, encoding='latin-1', newline='') as fh:
        r = csv.reader(fh)
        next(r)
        for row in r:
            if len(row) < 3:
                continue
            d = dt.datetime.strptime(row[0].strip(), '%d.%m.%Y').date()
            tx, tn = row[1].strip(), row[2].strip()
            if tn:
                tmin[d] = float(tn)
            if tn and tx:
                tavg[d] = (float(tn) + float(tx)) / 2
    return tmin, tavg, dict(name='Luxembourg/Findel Airport', elevation_m=367.97, url=SOURCE['dataset_url'])
