"""Loaders for daily station data used by compute-climate-presets.py.

Every module in this package is one data source and must provide:

    SOURCE = dict(
        name='Météo-France',                       # shown on the site
        licence='Licence Ouverte / Open Licence 2.0 (Etalab)',
        licence_url='https://...',                 # page with the licence text
        licence_quote='...',                       # verbatim clause that permits commercial use with attribution
        attribution='Météo-France, Données climatologiques de base',
    )

    def load(cache_dir, station_id) -> (tmin, tavg, meta)
        tmin, tavg: dict[datetime.date, float] in °C (daily minimum at 2 m, daily mean), all available years
                    (the caller restricts to the period). Values failing the source's quality flags are left out.
        meta: dict(name=str, elevation_m=float|None, url=str)  # url = public page for the station or dataset

Downloads go to cache_dir (create files only there). Use only the standard library.
Only sources whose licence permits commercial use with attribution are allowed here.
"""
import datetime as dt

SPIKE_K = 6.0


def drop_cold_spikes(tmin, threshold=2.0):
    """Remove isolated cold nights (gap-fill artefacts): a night <= threshold is dropped when both
    neighbouring days exist and are more than SPIKE_K warmer."""
    for d, v in list(tmin.items()):
        if v <= threshold:
            nb = [tmin.get(d + dt.timedelta(k)) for k in (-1, 1)]
            if all(x is not None and x > v + SPIKE_K for x in nb):
                del tmin[d]
    return tmin
