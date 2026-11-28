# Balíček města Rakovník (`rakovnik`)

Balíček města pro jádro 3D mapy ([raccoonapps/3dmap](https://github.com/raccoonapps/3dmap), contract 0.2, druh `city`)
ve vlastním repu. Nese jen vstupy města (oblast, nastavení mapy, speciality), žádný kód jádra ani hotové dlaždice.

## Obsah

- `package.json`: hlavička (id, verze, contract, pořadí v mapě `order`, licence, odkaz na 2D izomapu Rakovníku).
- `manifest.json`: manifest oblasti pro `python -m pipeline.area`. Zatím centrum: 4 dlaždice (Husovo náměstí, staré
  město, sídliště, nádraží), podoblasti `regions: auto` (nejvýš 5 dlaždic), terén z DMR 5G. Celá obec je 12 dlaždic:
  geometrie `polygon` s hranicí obce Rakovník (OSM relace 442374, `api.openstreetmap.org/api/0.6/relation/442374/full.json`,
  vnější prstenec zjednodušený na ~25 m, ODbL) a `buffer_m: 100`; přidat ji vedle dlaždic a pustit `run` (oblast se
  jen zvětší).
- `map.json`: oblasti živého 3D a pohled; zapisuje ho `python -m pipeline.area add|run rakovnik`, ručně se needituje.
- `area.json`: hlavička specialit. Další speciality (modely, stáda, povrchy, opravy terénu) přibudou jako soubory
  podle `docs/specials.md` v jádře.
- `transit/pid.json`: MHD z GTFS Pražské integrované dopravy (autobusy, které oblastí jezdí, licence CC BY 4.0);
  připnutý snímek jízdního řádu `transit/data/pid.json`. Nový snímek (síť, ZIP ~50 MB):
  `python -m pipeline.specials fetch rakovnik pid`, do mapy bez nové přípravy scén `python -m pipeline.live3d.export --regions-only`.
- Vlaky (R24, U12, U14…) zatím ne: osu trati umí vyrobit jen `tools/live3d/prepare_trains.py` pro Ústí–Liberec.

## Pro agenta: instalace

Z kořene pracovní kopie jádra (Python z `.venv`, na Windows `.venv/Scripts/python` s `PYTHONUTF8=1`):

1. Vydaný balíček: v `packages.json` jádra je požadavek
   `{ "id": "rakovnik", "kind": "city", "git": "https://github.com/raccoonapps/3dmap-area-rakovnik.git", "version": "^1.0" }`,
   pak `python -m pipeline.packages update rakovnik` a `python -m pipeline.packages install`. Balíček se objeví
   v `areas/rakovnik/` jako checkout zamčeného commitu.
2. Vývoj: klon tohoto repa vedle jádra (`../3dmap-area-rakovnik`) a v jádře `packages.local.json`
   `{ "only": ["rakovnik"], "paths": { "rakovnik": "../3dmap-area-rakovnik" } }`, pak `python -m pipeline.packages install`.
   `areas/rakovnik` je pak odkaz na tuto složku a `only` omezí mapu, stavbu i kontroly jen na Rakovník.

## Pro agenta: použití

- Plán bez zápisu: `python -m pipeline.area plan rakovnik` (dlaždice, podoblasti, odhad času a místa).
- Stavba: `python -m pipeline.area run rakovnik` (stáhne ČÚZK a Overture jen pro dlaždice oblasti, připraví scény,
  export, brána kvality, zveřejnění do `site/3d`; obnovitelné, log `build/areas/rakovnik/run.log`). Pak
  `python -m pipeline.build_html` a náhled `npm run preview` → http://localhost:8000/?view=3d&focus=rakovnik.
- Změna rozsahu: uprav `geometry` v `manifest.json` a pusť znovu `run`. Zmenšení oblasti `add` odmítne (ručně).
- Speciality podle `docs/specials.md` jádra: model dominanty `models/<name>/model.json` (podle fotek, aspoň dvě s licencí
  nebo od uživatele), MHD `transit/<name>.json` se snímkem jízdního řádu v `transit/data/`, `herds.json`, `surfaces.json`,
  `terrain-fixes.geojson`. Plugin nebo zdroj jen pro Rakovník patří do `plugins/<id>/` nebo `sources/<id>/`
  (`docs/plugins.md`), každý s vlastním `AGENTS.md`.
- Podklady z 2D izomapy Rakovníku (repo izomapa-rakovnik: fotky dominant, příběhy míst, nastavení MHD PID) se dají
  převzít, ale každá položka musí mít ověřený zdroj (`sources`).

## Nová verze

1. Změny v tomto repu, zvyš `version` v `package.json` (oprava 1.0.x, nová oblast nebo specialita 1.x.0, nekompatibilní 2.0.0).
2. Kontrola v jádře (níže), commit, tag `vX.Y.Z`, push větve i tagu. Tag se po vydání neposouvá.
3. V jádře `python -m pipeline.packages update rakovnik` a commit `packages.lock.json`.

## Kontrola

```
PYTHONUTF8=1 python -m pipeline.packages check
PYTHONUTF8=1 python -m pipeline.specials check rakovnik
PYTHONUTF8=1 python -m pipeline.area check
PYTHONUTF8=1 python -m contract.check areas/rakovnik/package.json
```

## Pravidla

- Balíček mění jen čtverce Rakovníku. Tvary a polohy jen z ortofota ČÚZK, otevřených dat (OSM ODbL, ČÚZK, Overture)
  nebo z fotek, které pořídil autor; nikdy neobkresluj z Google Maps, Apple Maps ani Mapy.cz. Nic si nevymýšlej.
- Bez zmínek o AI v gitu: commity, PR, tagy a popisy vydání nezmiňují Clauda ani jiného AI asistenta (žádné `Co-Authored-By: Claude…`, „Generated with Claude Code“ ani podobné podpisy).
- Do repa nepatří hotové dlaždice, stažená data, fotky (`photos/`) ani tajemství.
- Komunikuj česky, názvy souborů anglicky. Celý návod jádra: `AGENTS.md` a `CLAUDE.md` v kořeni jádra.
