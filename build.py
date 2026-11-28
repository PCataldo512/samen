#!/usr/bin/env python3
"""Baut die statische Samen-Datenbank fuer GitHub Pages.

Eingabe:
  data/*.json   eine Datei pro Samentuete (Schema wie samen/ausgabe/*.json)
  data/*.jsonl  optional, mehrere Tueten pro Datei (z.B. samen_lauf15.jsonl)
  fotos/        optional, PXL_....jpg (auch PXL_....RAW-01.COVER.jpg wird erkannt)

Ausgabe (Ordner _site/):
  index.html            Uebersicht mit Suche und Filtern
  pflanze/<id>.html     Detailseite je Tuete
  pflanzen.json         alle Daten in einer Datei (fuer Apps/Skripte)
  sitemap.xml, robots.txt, 404.html, .nojekyll

Aufruf:
  python build.py                          # lokal, Links relativ
  SITE_URL=https://name.github.io/samen python build.py   # fuer sitemap/canonical
"""
import datetime as dt
import html
import json
import os
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).parent
DATA = ROOT / "data"
FOTOS = ROOT / "fotos"
OUT = ROOT / "_site"
SITE_URL = os.environ.get("SITE_URL", "").rstrip("/")
SITE_TITLE = os.environ.get("SITE_TITLE", "Samen-Datenbank")
TODAY = dt.date.today()

MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"]
LANG = dict(it="Italienisch", en="Englisch", fr="Französisch", de="Deutsch", el="Griechisch",
            ro="Rumänisch", es="Spanisch", pt="Portugiesisch", sq="Albanisch", hr="Kroatisch",
            sl="Slowenisch", nl="Niederländisch", sv="Schwedisch", cs="Tschechisch",
            sk="Slowakisch", pl="Polnisch", hu="Ungarisch")
E = lambda s: html.escape(str(s), quote=True)

TH = [("min_temp", "Min. Temperatur (°C)"), ("max_temp", "Max. Temperatur (°C)"),
      ("min_light_lux", "Min. Licht (lux)"), ("max_light_lux", "Max. Licht (lux)"),
      ("min_light_mmol", "Min. Licht (mmol/m²/d)"), ("max_light_mmol", "Max. Licht (mmol/m²/d)"),
      ("min_env_humid", "Min. Luftfeuchte (%)"), ("max_env_humid", "Max. Luftfeuchte (%)"),
      ("min_soil_moist", "Min. Bodenfeuchte (%)"), ("max_soil_moist", "Max. Bodenfeuchte (%)"),
      ("min_soil_ec", "Min. Boden-EC (µS/cm)"), ("max_soil_ec", "Max. Boden-EC (µS/cm)")]
CARE = [("light", "Licht"), ("watering", "Gießen"), ("soil", "Boden"), ("soil_ph", "Boden-pH"),
        ("fertilization", "Düngung"), ("pruning", "Schnitt")]
SEED = [("brand", "Hersteller"), ("variety", "Sorte"), ("ean", "EAN"), ("lot", "Charge"),
        ("packed", "Abgepackt"), ("expiry", "Haltbar bis"), ("days_to_harvest", "Tage bis Ernte"),
        ("quantity", "Menge"), ("hardiness", "Frosthärte")]
AN = [("Temperatur", [("temp_keimung", "Keimtemperatur"), ("temp_pflanze", "Wachstumstemperatur"),
                      ("bodentemp", "Bodentemperatur")]),
      ("Gießen & Boden", [("giessen", "Gießen"), ("bodenfeuchte", "Bodenfeuchte"),
                          ("boden_art", "Bodenart"), ("boden_struktur", "Bodenstruktur"),
                          ("naehrstoffe", "Nährstoffe")]),
      ("Aussaat", [("saat_feuchte", "Feuchtigkeit bei der Aussaat"), ("saat_umgebung", "Aussaat-Umgebung"),
                   ("saat_nordelsass", "Aussaat im Nordelsass (7b)"), ("seed:depth_cm", "Saattiefe (cm)"),
                   ("seed:row_spacing_cm", "Reihenabstand (cm)"), ("seed:plant_spacing_cm", "Pflanzabstand (cm)")]),
      ("Pflege & Stützen", [("pflege", "Pflege"), ("stuetzen", "Stützen")]),
      ("Ernte", [("ernte_zeit", "Erntezeit"), ("ernte_reife", "Erntereife"), ("abraeumen", "Abräumen")]),
      ("Standort", [("standort_gewaechshaus", "Gewächshaus"), ("standort_freiland", "Freiland")]),
      ("Schädlinge & Krankheiten", [("schaedlinge", "Schädlinge"), ("krankheiten", "Krankheiten"),
                                    ("vorbeugung", "Vorbeugung"), ("massnahmen", "Maßnahmen")])]
SRC_LABEL = {"tuete": "Tüte", "recherche": "Recherche", "schaetzung": "Schätzung"}

CSS = """
:root{--bg:#0f1115;--card:#191c24;--field:#232833;--line:#2c313c;--txt:#e3e5ea;--mut:#9aa1ae;--acc:#7fd18b;--link:#8fb5ff}
@media (prefers-color-scheme:light){:root{--bg:#f5f6f3;--card:#fff;--field:#f0f2ee;--line:#dde1d8;--txt:#1d2318;--mut:#5d6657;--acc:#2f7d3a;--link:#255fc7}}
*{box-sizing:border-box}body{background:var(--bg);color:var(--txt);font:16px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;margin:0}
.w{max-width:1000px;margin:auto;padding:20px}a{color:var(--link)}h1{font-size:1.7rem;margin:.2em 0}h2{font-size:1.15rem;margin:0 0 .6em}
.mut{color:var(--mut)}.card{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:18px;margin-bottom:18px}
.lb{font-weight:600;margin:12px 0 4px;font-size:.9rem}.v{background:var(--field);padding:8px 12px;border-radius:6px;white-space:pre-wrap}
h3{font-size:1rem;margin:22px 0 0;border-bottom:1px solid var(--line);padding-bottom:4px}
.s{font-size:11px;padding:1px 7px;border-radius:9px;margin-left:8px;color:#000;font-weight:500;vertical-align:middle}
.tuete{background:#3ccf6e}.recherche{background:#4aa8f0}.schaetzung{background:#ffb020}
table{width:100%;border-collapse:collapse}td,th{padding:6px 8px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}
.ph{display:flex;gap:10px;overflow-x:auto}.ph img{height:220px;border-radius:8px}
.cal{display:grid;grid-template-columns:110px repeat(12,1fr);gap:2px;font-size:.75rem}.cal div{padding:3px 0;text-align:center}
.cal .r{text-align:left}.c-in{background:#c98b2e}.c-out{background:#3c9a4e}.c-har{background:#c4473a}.cal .e{background:var(--field)}
.tag{display:inline-block;font-size:.75rem;padding:1px 8px;border-radius:9px;background:var(--field);margin:2px 4px 2px 0}
.tag.bad{background:#a33;color:#fff}
.filters{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}.filters input,.filters select{background:var(--field);color:var(--txt);border:1px solid var(--line);border-radius:6px;padding:8px;font:inherit}
.filters input[type=search]{flex:1 1 260px}.filters label{display:flex;align-items:center;gap:5px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:12px}
.item{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:14px;text-decoration:none;color:var(--txt);display:block}
.item:hover{border-color:var(--acc)}.item b{display:block}.item i{color:var(--mut);font-size:.9rem}
.hide{display:none}footer{font-size:.8rem;color:var(--mut);margin-top:30px}
"""


# ---------- Laden ----------
def load():
    recs = {}
    for p in sorted(DATA.glob("*.jsonl")):
        for line in p.read_text(encoding="utf-8").splitlines():
            if line.strip():
                d = json.loads(line)
                recs[d["id"]] = d
    for p in sorted(DATA.glob("*.json")):  # Einzeldateien gewinnen gegen jsonl
        d = json.loads(p.read_text(encoding="utf-8"))
        recs[d.get("id") or p.stem] = d
    return list(recs.values())


def find_fotos():
    m = {}
    if FOTOS.exists():
        for p in FOTOS.iterdir():
            if p.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp"):
                key = re.match(r"(PXL_\d{8}_\d+)", p.name)
                m[key.group(1) if key else p.stem] = p
    return m


def copy_foto(src, name):
    """Verkleinert auf max. 1400 px (spart Platz und Ladezeit), sonst einfache Kopie."""
    dst = OUT / "fotos" / f"{name}.jpg"
    try:
        from PIL import Image, ImageOps
        im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
        im.thumbnail((1400, 1400))
        im.save(dst, "JPEG", quality=80, optimize=True, progressive=True)
    except Exception:
        shutil.copy(src, dst)
    return dst.name


# ---------- Hilfen ----------
def val(v):
    if v is None or v == "" or v == []:
        return None
    if isinstance(v, list):
        return ", ".join(MON[m - 1] for m in v)
    return str(v)


def fld(label, v, src, key):
    v = val(v)
    if v is None:
        return ""
    s = (src or {}).get(key)
    badge = f'<span class="s {s}">{SRC_LABEL.get(s, s)}</span>' if s in SRC_LABEL else ""
    return f'<div class="lb">{E(label)}{badge}</div><div class="v">{E(v)}</div>'


def family(d):
    return (d.get("category") or "").split(",")[0].strip() or "unbekannt"


def expiry_date(x):
    m = re.match(r"(\d{4})(?:-(\d{1,2}))?", str(x or ""))
    if not m:
        return None
    y, mo = int(m.group(1)), int(m.group(2) or 12)
    return dt.date(y, mo, 28)


def expired(d):
    e = expiry_date(d.get("seed", {}).get("expiry"))
    return bool(e and e < TODAY)


def calendar(sd):
    rows = [("Vorkultur", sd.get("sow_indoor_months") or [], "c-in"),
            ("Freiland", sd.get("sow_outdoor_months") or [], "c-out"),
            ("Ernte", sd.get("harvest_months") or [], "c-har")]
    if not any(r[1] for r in rows):
        return ""
    h = ['<div class="cal"><div></div>'] + [f"<div>{m}</div>" for m in MON]
    for name, ms, cls in rows:
        h.append(f'<div class="r">{name}</div>')
        h += [f'<div class="{cls if i + 1 in ms else "e"}"></div>' for i in range(12)]
    h.append("</div>")
    return '<div class="card"><h2>Aussaatkalender (laut Tüte)</h2>' + "".join(h) + "</div>"


def head(title, desc, canonical_path, prefix, extra=""):
    canon = f'<link rel="canonical" href="{E(SITE_URL + "/" + canonical_path)}">' if SITE_URL else ""
    return (f'<!DOCTYPE html><html lang="de"><head><meta charset="utf-8">'
            f'<meta name="viewport" content="width=device-width,initial-scale=1">'
            f"<title>{E(title)}</title><meta name=\"description\" content=\"{E(desc)}\">{canon}"
            f'<meta property="og:title" content="{E(title)}"><meta property="og:description" content="{E(desc)}">'
            f'<link rel="stylesheet" href="{prefix}style.css">{extra}</head><body><div class="w">')


def describe(d):
    sd, an = d.get("seed", {}), d.get("anbau", {})
    parts = [d.get("scientific_name"), sd.get("brand") and f"Saatgut von {sd['brand']}",
             an.get("saat_nordelsass") or an.get("saat_umgebung")]
    return f'{d["display_pid"]}: ' + ". ".join(p for p in parts if p)[:150]


# ---------- Seiten ----------
def render_plant(d, fotomap):
    s, sd, an, c, t = d.get("sources", {}), d.get("seed", {}), d.get("anbau", {}), d.get("care", {}), d.get("thresholds", {})
    title = f'{d["display_pid"]} – {SITE_TITLE}'
    ld = {"@context": "https://schema.org", "@type": "Thing", "name": d["display_pid"],
          "alternateName": [n["name"] for n in d.get("common_names", [])],
          "description": describe(d), "identifier": d["id"]}
    if sd.get("brand"):
        ld["brand"] = sd["brand"]
    h = [head(title, describe(d), f'pflanze/{d["id"]}.html', "../",
              f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>')]
    h.append(f'<p><a href="../index.html">← Zur Übersicht</a></p><h1>{E(d["display_pid"])}</h1>')
    h.append(f'<p class="mut"><i>{E(d.get("scientific_name", ""))}</i> · {E(family(d))}'
             + (' <span class="tag bad">Haltbarkeit abgelaufen</span>' if expired(d) else "") + "</p>")

    imgs = []
    for f in d.get("fotos", []):
        if f in fotomap:
            name = copy_foto(fotomap[f], f)
            imgs.append(f'<img src="../fotos/{name}" alt="Samentüte {E(d["display_pid"])}" loading="lazy">')
    if imgs:
        h.append('<div class="card ph">' + "".join(imgs) + "</div>")

    h.append(calendar(sd))
    h.append('<div class="card"><h2>Steckbrief</h2>'
             + fld("Botanischer Name", d.get("scientific_name"), s, "scientific_name")
             + fld("Familie / Gattung", d.get("category"), s, "category")
             + fld("Herkunft", d.get("origin"), s, "origin")
             + fld("Kurzname", d.get("alias"), s, "alias") + "</div>")
    if d.get("common_names"):
        h.append('<div class="card"><h2>Namen</h2><table><tr><th>Name</th><th>Sprache</th></tr>'
                 + "".join(f'<tr><td>{E(n["name"])}</td><td>{E(LANG.get(n["lang"], n["lang"]))}</td></tr>'
                           for n in d["common_names"]) + "</table></div>")
    h.append('<div class="card"><h2>Saatgut</h2>' + "".join(fld(l, sd.get(k), s, "seed." + k) for k, l in SEED) + "</div>")

    carev = {" ".join(str(v).lower().split()) for v in c.values() if v}
    sec = []
    for ttl, fs in AN:
        rows = []
        for k, l in fs:
            if k.startswith("seed:"):
                rows.append(fld(l, sd.get(k[5:]), s, "seed." + k[5:]))
            elif an.get(k) and " ".join(an[k].lower().split()) not in carev:
                rows.append(fld(l, an[k], s, "anbau." + k))
        rows = [r for r in rows if r]
        if rows:
            sec.append(f"<h3>{ttl}</h3>" + "".join(rows))
    h.append('<div class="card"><h2>Pflege</h2>' + "".join(fld(l, c.get(k), s, "care." + k) for k, l in CARE) + "</div>")
    if sec:
        h.append('<div class="card"><h2>Anbau</h2>' + "".join(sec) + "</div>")
    thr = "".join(fld(l, t.get(k), s, "thresholds." + k) for k, l in TH)
    if thr:
        h.append('<div class="card"><h2>Grenzwerte (Sensoren)</h2>' + thr + "</div>")
    if d.get("notes") or d.get("urls"):
        links = "".join(f'<div><a href="{E(u if u.startswith("http") else "https://" + u)}" rel="nofollow">{E(u)}</a></div>'
                        for u in d.get("urls", []))
        h.append(f'<div class="card"><h2>Hinweise</h2><div class="v">{E(d.get("notes", ""))}</div>{links}</div>')
    h.append('<p class="mut">Quellen-Kennzeichnung: <span class="s tuete">Tüte</span> von der Packung, '
             '<span class="s recherche">Recherche</span> aus dem Web, <span class="s schaetzung">Schätzung</span> allgemeines Gartenwissen.</p>')
    h.append(f'<p><a href="../daten/{E(d["id"])}.json" download>Rohdaten (JSON)</a> · <a href="../index.html">Zur Übersicht</a></p></div></body></html>')
    return "".join(h)


def render_index(recs):
    fams = sorted({family(d) for d in recs})
    brands = sorted({(d.get("seed", {}).get("brand") or "unbekannt").split(" (")[0].split(" / ")[0] for d in recs})
    items = []
    for d in sorted(recs, key=lambda x: x["display_pid"].lower()):
        sd = d.get("seed", {})
        brand = (sd.get("brand") or "unbekannt").split(" (")[0].split(" / ")[0]
        sow = sorted(set((sd.get("sow_indoor_months") or []) + (sd.get("sow_outdoor_months") or [])))
        blob = " ".join([d["display_pid"], d.get("scientific_name", ""), d.get("alias", ""), brand,
                         d.get("category", "")] + [n["name"] for n in d.get("common_names", [])]).lower()
        tags = "".join(f'<span class="tag">{MON[m - 1]}</span>' for m in sow)
        if expired(d):
            tags += '<span class="tag bad">abgelaufen</span>'
        items.append(
            f'<a class="item" href="pflanze/{E(d["id"])}.html" data-text="{E(blob)}" data-fam="{E(family(d))}" '
            f'data-brand="{E(brand)}" data-sow="{",".join(map(str, sow))}" data-exp="{int(expired(d))}">'
            f'<b>{E(d["display_pid"])}</b><i>{E(d.get("scientific_name", ""))}</i>'
            f'<div class="mut">{E(brand)} · {E(family(d))}</div><div>{tags}</div></a>')
    opt = lambda xs: "".join(f'<option value="{E(x)}">{E(x)}</option>' for x in xs)
    js = """<script>
const q=document.getElementById('q'),f=document.getElementById('fam'),b=document.getElementById('brand'),
m=document.getElementById('mon'),x=document.getElementById('exp'),n=document.getElementById('n');
const its=[...document.querySelectorAll('.item')];
function run(){const t=q.value.toLowerCase().trim().split(/\\s+/).filter(Boolean);let c=0;
for(const i of its){const d=i.dataset;const ok=t.every(w=>d.text.includes(w))&&(!f.value||d.fam==f.value)
&&(!b.value||d.brand==b.value)&&(!m.value||d.sow.split(',').includes(m.value))&&(!x.checked||d.exp=='0');
i.classList.toggle('hide',!ok);if(ok)c++}n.textContent=c;
const u=new URLSearchParams();if(q.value)u.set('q',q.value);if(f.value)u.set('fam',f.value);if(b.value)u.set('brand',b.value);
if(m.value)u.set('mon',m.value);if(x.checked)u.set('exp','0');history.replaceState(null,'','?'+u)}
const p=new URLSearchParams(location.search);q.value=p.get('q')||'';f.value=p.get('fam')||'';b.value=p.get('brand')||'';
m.value=p.get('mon')||'';x.checked=p.get('exp')=='0';
[q,f,b,m,x].forEach(e=>e.addEventListener('input',run));run();
</script>"""
    desc = f"Meine Samentüten-Datenbank: {len(recs)} Sorten mit Aussaatkalender, Pflege und Anbauhinweisen für das Nordelsass (Zone 7b)."
    return (head(SITE_TITLE, desc, "", "")
            + f'<h1>{E(SITE_TITLE)}</h1><p class="mut">{E(desc)} Treffer: <b id="n">{len(recs)}</b></p>'
            + '<div class="filters"><input id="q" type="search" placeholder="Suche: Name, Sorte, Hersteller, botanisch …" autofocus>'
            + f'<select id="fam"><option value="">Alle Familien</option>{opt(fams)}</select>'
            + f'<select id="brand"><option value="">Alle Hersteller</option>{opt(brands)}</select>'
            + '<select id="mon"><option value="">Aussaat: jeder Monat</option>'
            + "".join(f'<option value="{i + 1}">Aussaat im {m}</option>' for i, m in enumerate(MON)) + "</select>"
            + '<label><input id="exp" type="checkbox"> nur haltbare</label></div>'
            + '<div class="grid">' + "".join(items) + "</div>"
            + f'<footer>Stand {TODAY:%d.%m.%Y} · <a href="pflanzen.json">alle Daten als JSON</a></footer></div>'
            + js + "</body></html>")


def main():
    recs = load()
    if not recs:
        raise SystemExit("Keine Daten in data/ gefunden.")
    if OUT.exists():
        shutil.rmtree(OUT)
    (OUT / "pflanze").mkdir(parents=True)
    (OUT / "fotos").mkdir()
    (OUT / "daten").mkdir()
    fotomap = find_fotos()
    (OUT / "style.css").write_text(CSS, encoding="utf-8")
    for d in recs:
        (OUT / "pflanze" / f'{d["id"]}.html').write_text(render_plant(d, fotomap), encoding="utf-8")
        (OUT / "daten" / f'{d["id"]}.json').write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
    (OUT / "index.html").write_text(render_index(recs), encoding="utf-8")
    (OUT / "pflanzen.json").write_text(json.dumps(sorted(recs, key=lambda d: d["id"]), ensure_ascii=False), encoding="utf-8")
    (OUT / ".nojekyll").write_text("")
    static = ROOT / "static"  # z.B. Google-Bestaetigungsdatei, favicon
    if static.exists():
        shutil.copytree(static, OUT, dirs_exist_ok=True)
    (OUT / "404.html").write_text(head("Nicht gefunden", "Seite nicht gefunden", "404.html", (SITE_URL or "") + "/")
                                  + f'<h1>Nicht gefunden</h1><p><a href="{E((SITE_URL or "") + "/")}">Zur Übersicht</a></p></div></body></html>', encoding="utf-8")
    if SITE_URL:
        urls = [f"{SITE_URL}/"] + [f'{SITE_URL}/pflanze/{d["id"]}.html' for d in recs]
        (OUT / "sitemap.xml").write_text(
            '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
            + "".join(f"<url><loc>{E(u)}</loc><lastmod>{TODAY}</lastmod></url>" for u in urls) + "</urlset>", encoding="utf-8")
        (OUT / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {SITE_URL}/sitemap.xml\n", encoding="utf-8")
    else:
        (OUT / "robots.txt").write_text("User-agent: *\nAllow: /\n", encoding="utf-8")
    n_img = len(list((OUT / "fotos").iterdir()))
    print(f"{len(recs)} Tüten, {n_img} Fotos -> {OUT}")


if __name__ == "__main__":
    main()
