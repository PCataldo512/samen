"""KNMI (Royal Netherlands Meteorological Institute), Daggegevens van het weer in Nederland (etmgeg_<stn>.zip).
Station id = KNMI station number (e.g. '260' De Bilt). TN/TG are in 0.1 °C; the files carry no quality flags
(KNMI validates on working days and fills gaps), empty fields = missing."""
import datetime as dt, io, os, urllib.request, zipfile

SOURCE = dict(
    name='KNMI',
    licence='Creative Commons Zero (CC0), Naamsvermelding "bron: KNMI"',
    licence_url='https://www.knmi.nl/copyright',
    licence_quote='Tenzij anders vermeld is op de inhoud van deze website de Creative Commons zero verklaring (CC0) van '
                  'toepassing. U mag de inhoud van deze website hergebruiken onder naamsvermelding “bron: KNMI”',
    attribution='Bron: KNMI, Daggegevens van het weer in Nederland',
    dataset_url='https://www.knmi.nl/nederland-nu/klimatologie/daggegevens',
)
URL = 'https://cdn.knmi.nl/knmi/map/page/klimatologie/gegevens/daggegevens/etmgeg_{stn}.zip'
# name, elevation of the station (m, KNMI station list); the data files do not contain them
STATIONS = {
    '240': ('Schiphol', -3.3), '260': ('De Bilt', 2.0), '280': ('Eelde', 3.5), '380': ('Maastricht (Beek)', 114.3),
}


def load(cache_dir, station_id):
    path = os.path.join(cache_dir, f'etmgeg_{station_id}.zip')
    if not os.path.exists(path):
        urllib.request.urlretrieve(URL.format(stn=station_id), path)
    tmin, tavg = {}, {}
    with zipfile.ZipFile(path) as z:
        name = [n for n in z.namelist() if n.endswith('.txt')][0]
        for line in io.TextIOWrapper(z.open(name), encoding='latin-1'):
            if line.startswith('#') and 'YYYYMMDD' in line:
                cols = [c.strip() for c in line.lstrip('# ').split(',')]
                continue
            if not line.strip() or not line.strip()[0].isdigit():
                continue
            f = [c.strip() for c in line.split(',')]
            s = f[cols.index('YYYYMMDD')]
            d = dt.date(int(s[:4]), int(s[4:6]), int(s[6:8]))
            tn, tg, tx = (f[cols.index(c)] for c in ('TN', 'TG', 'TX'))
            if tn:
                tmin[d] = int(tn) / 10
            if tg:
                tavg[d] = int(tg) / 10
            elif tn and tx:
                tavg[d] = (int(tn) + int(tx)) / 20
    nm, el = STATIONS.get(station_id, (station_id, None))
    return tmin, tavg, dict(name=nm, elevation_m=el, url=SOURCE['dataset_url'])
