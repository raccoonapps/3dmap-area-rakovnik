# Rakovník – balíček města pro 3D mapu

Balíček města pro [raccoonapps/3dmap](https://github.com/raccoonapps/3dmap) (contract 0.2, druh `city`).
Nese jen vstupy města, žádný kód jádra ani hotové dlaždice:

| soubor | obsah |
|---|---|
| `package.json` | hlavička balíčku: id, verze, contract, pořadí v mapě, licence |
| `manifest.json` | oblast: zatím centrum (4 dlaždice 2,3 × 2,3 km kolem Husova náměstí), terén DMR 5G |
| `map.json` | oblasti živého 3D a výchozí pohled (zapisuje stavba oblasti) |
| `area.json` | hlavička specialit (modely, stáda, povrchy přibudou jako další soubory) |
| `transit/pid.json` | MHD podle jízdních řádů PID (GTFS, CC BY 4.0) se snímkem v `transit/data/pid.json` |

Návod pro agenta (instalace, použití, nová verze, kontrola) je v [AGENTS.md](AGENTS.md).

## Verze

Verze jsou tagy `vX.Y.Z` (semver). Jádro je instaluje podle zámku:

```
python -m pipeline.packages update rakovnik
python -m pipeline.packages install
```

## Zdroje dat

Jízdní řády © PID (ROPID), otevřená data pod licencí CC BY 4.0 (https://pid.cz/o-systemu/opendata/), oříznuté
na oblast a vzorový týden. Hranice obce © přispěvatelé OpenStreetMap (ODbL). Terén, ortofoto a výšky staveb ČÚZK, budovy a silnice
Overture Maps a OpenStreetMap; uvedení zdrojů ukazuje mapa v patičce.
