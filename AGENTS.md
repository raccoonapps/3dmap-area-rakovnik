# Balíček města Rakovník (`rakovnik`)

Balíček města pro jádro 3D mapy ([raccoonapps/3dmap](https://github.com/raccoonapps/3dmap), contract 0.2, druh `city`)
ve vlastním repu. Nese jen vstupy města (oblast, nastavení mapy, speciality), žádný kód jádra ani hotové dlaždice.

Společná pravidla všech rep raccoonapps jsou v [.agents/shared-rules.md](.agents/shared-rules.md) (spravuje je
[raccoonapps/map-ai-notes](https://github.com/raccoonapps/map-ai-notes), tady se needitují). Pravidla v tomto
souboru platí jen pro toto repo a mají přednost.

## Obsah

- `package.json`: npm balíček (`name`, `version`, `dependencies` s knihovnami pluginů, `peerDependencies`) s hlavičkou mapy pod klíčem `3dmap` (id, contract, pořadí v mapě `order`, licence, odkaz na 2D izomapu Rakovníku). Verze je npm `version`, vydání je tag `vX.Y.Z`.
- `manifest.json`: manifest oblasti pro `python -m pipeline.area`. Celá obec: 12 dlaždic, 4 podoblasti (`regions: auto`,
  nejvýš 5 dlaždic), terén z DMR 5G. Geometrie jsou původní 4 dlaždice centra (Husovo náměstí, staré město, sídliště,
  nádraží) a `polygon` s hranicí obce Rakovník (OSM relace 442374, `api.openstreetmap.org/api/0.6/relation/442374/full.json`,
  vnější prstenec zjednodušený na ~25 m, ODbL) s `buffer_m: 100`. Okrajová podoblast se zastávkami v Lišanech (sousední
  obec) jízdní řád MHD nemá.
- `map.json`: oblasti živého 3D a pohled; zapisuje ho `python -m pipeline.area add|run rakovnik`, ručně se needituje.
- `area.json`: hlavička specialit. Další speciality (modely, stáda, povrchy, opravy terénu) přibudou jako soubory
  podle `docs/specials.md` v jádře.
- `transit/pid.json`: MHD z GTFS Pražské integrované dopravy (autobusy, které oblastí jezdí, licence CC BY 4.0);
  připnutý snímek jízdního řádu `transit/data/pid.json`. Nový snímek (síť, ZIP ~50 MB):
  `python -m pipeline.specials fetch rakovnik pid`, do mapy bez nové přípravy scén `python -m pipeline.live3d.export --regions-only`.
- `trains/`: všechny vlaky, které Rakovníkem projedou (301 vlaků JR2027, všechny linky a dopravci), po jedné lince na
  směr z nádraží (`scope: section`, bez `train_numbers`): `vychod` (trať 120 na Lužnou, kolej 5, od Rakovník zastávky), `zapad` (trať 161 přes Rakovník západ na Senomaty, kolej 2), `lubna`
  (trať 162 na Lubnou, kolej 4), `chlum` (trať 174 na Chlum u Rakovníka, kolej 3) a `sever` (trať 126 na Chrášťany,
  kolej 1 bez zastavovacího místa v OSM, `stop_position: false`). Linky na západ, do Lubné a na sever vjíždějí do mapy
  na jejím okraji (vjezd s časem dopočteným z jízdního řádu). Vlak, který Rakovníkem projíždí z jednoho směru do
  druhého, se v odjezdu předá lince, kam pokračuje. Všechny vlaky směru se kreslí po jeho hlavní koleji.
  Podklady v `trains/data/`: `rakovnik-osm.json` (koleje a zastavovací místa z Overpass API, ODbL, otisk v receptech
  `axis`), `<směr>-geometry.json` (osy) a `<směr>-cisjr.zip` (zprávy CZPTT z JR2026 a JR2027, platí 28. 11. 2026 – 11. 12. 2027, bez mimořádných změn
  během roku, např. výluk).
  Osy znovu (po novém zveřejnění mapy nebo změně receptu): `python -m pipeline.specials train-axis rakovnik <směr>`;
  jízdní řád z JR<rok>.zip (víc ročních řádů opakováním `--annual`/`--url`): `python -m pipeline.specials train-source rakovnik <směr> --annual JR<rok>.zip --url …
  --valid-from … --valid-to …` (návod `docs/specials.md` v jádře, oddíl Vlaky). Potřebuje jádro s úsekem linky,
  receptem osy a víc linkami naráz v prohlížeči (větev `feat/trains-any-line`).
- `webcams.json`: webkamery pro plugin Webkamery v jádře (`plugins/webcams/AGENTS.md`, #292): centrum (WebCamLive,
  provoz United Networks; stránka kamery nabízí oficiální kód pro vložení snímku s odkazem zpět, proto snímek v kartě)
  a Husovo náměstí (CBCNET; podmínky vložení nezveřejňuje, proto jen odkaz). Pohledy (poloha objektivu, výška, směr,
  sklon, zorné pole, zkreslení) jsou kalibrace ze staré izomapy Rakovníka (27. 11. 2026). Dopravní kamery ŘSD na D6
  leží mimo 3D oblast a jejich podmínky nejsou zveřejněné, v balíčku nejsou.

## Pro agenta: instalace

Balíček je npm balíček (`@raccoonapps/3dmap-area-rakovnik`, hlavička mapy pod klíčem `3dmap` v `package.json`, `docs/npm-packages.md`
v jádře). Do pracovní kopie jádra (z kořene jádra, Python z `.venv`, na Windows s `PYTHONUTF8=1`):

1. V `package.json` jádra je závislost `"@raccoonapps/3dmap-area-rakovnik": "github:raccoonapps/3dmap-area-rakovnik#semver:^1.1"`.
2. `npm install` stáhne nejvyšší tag v rozsahu (i knihovny z `dependencies`) a zamkne ho v `package-lock.json` jádra;
   pak `python -m pipeline.packages install` připojí balíček odkazem jako `areas/rakovnik/`.
3. Vývoj: repo naklonuj vedle jádra (`../3dmap-area-rakovnik`), v jádře do `packages.local.json` dej
   `{ "paths": { "rakovnik": "../3dmap-area-rakovnik" } }` a spusť `install`; `areas/rakovnik` je pak odkaz na tvou složku.
   Jen Rakovník: přidej `"only": ["rakovnik"]`, mapa, stavba i kontroly pak vidí jen toto město.
4. Knihovny pro pluginy patří do `dependencies` tohoto balíčku, knihovny jádra (three.js) do `peerDependencies`.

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

1. Změny dělej na větvi `release/<název>` (do `main` jen hotové vydání), zvyš `version` v `package.json`
   (oprava 1.x.y+1, nová věc 1.x+1.0, nekompatibilní 2.0.0).
2. Kontrola v jádře (níže), merge do `main`, tag `vX.Y.Z`, push větve i tagu. Tag se po vydání neposouvá.
3. V jádře uprav rozsah závislosti v `package.json` (když je potřeba), `npm install` a commit `package.json`
   a `package-lock.json`.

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
