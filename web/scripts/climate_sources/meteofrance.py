"""Météo-France, Données climatologiques de base - quotidiennes (data.gouv.fr), per département.
Station id = NUM_POSTE (8 digits, the first two are the département)."""
import csv, datetime as dt, gzip, os, urllib.request

SOURCE = dict(
    name='Météo-France',
    licence='Licence Ouverte / Open Licence 2.0 (Etalab)',
    licence_url='https://www.etalab.gouv.fr/wp-content/uploads/2017/04/ETALAB-Licence-Ouverte-v2.0.pdf',
    licence_quote='« Réutilisation » de l’« Information » objet de la présente licence, à des fins commerciales ou non, '
                  'dans le monde entier et pour une durée illimitée',
    attribution='Météo-France, Données climatologiques de base - quotidiennes (data.gouv.fr)',
    dataset_url='https://www.data.gouv.fr/fr/datasets/donnees-climatologiques-de-base-quotidiennes/',
)
BASE = 'https://meteofrance.s3.sbg.io.cloud.ovh.net/data/synchro_ftp/BASE/QUOT/'
FILES = ['Q_{dep}_previous-1950-2024_RR-T-Vent.csv.gz', 'Q_{dep}_latest-2025-2026_RR-T-Vent.csv.gz']
BAD_FLAGS = {'2'}  # 2 = douteuse en cours de vérification


def _num(row, h, col):
    v = row[h[col]].strip()
    if not v or row[h['Q' + col]].strip() in BAD_FLAGS:
        return None
    return float(v.replace(',', '.'))


def load(cache_dir, station_id):
    dep = station_id[:2]
    tmin, tavg, meta = {}, {}, {}
    for pattern in FILES:
        fn = pattern.format(dep=dep)
        path = os.path.join(cache_dir, fn)
        if not os.path.exists(path):
            try:
                urllib.request.urlretrieve(BASE + fn, path)
            except Exception:
                continue
        r = csv.reader(gzip.open(path, 'rt', encoding='utf-8', errors='replace'), delimiter=';')
        h = {k: i for i, k in enumerate(next(r))}
        for row in r:
            if row[0] != station_id:
                continue
            s = row[h['AAAAMMJJ']]
            d = dt.date(int(s[:4]), int(s[4:6]), int(s[6:8]))
            tn = _num(row, h, 'TN')
            tm = _num(row, h, 'TM')
            if tm is None:
                tm = _num(row, h, 'TNTXM')
            if tn is not None:
                tmin[d] = tn
            if tm is not None:
                tavg[d] = tm
            meta = dict(name=row[h['NOM_USUEL']].strip(), elevation_m=float(row[h['ALTI']] or 'nan'),
                        url=SOURCE['dataset_url'])
    return tmin, tavg, meta
