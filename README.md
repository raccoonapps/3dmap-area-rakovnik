# Rakovník – balíček města pro 3D mapu

Balíček města pro [raccoonapps/3dmap](https://github.com/raccoonapps/3dmap) (contract 0.2, druh `city`).
Nese jen vstupy města, žádný kód jádra ani hotové dlaždice:

| soubor | obsah |
|---|---|
| `package.json` | npm balíček (`name`, `version`, `dependencies`) a hlavička mapy pod klíčem `3dmap`: id, contract, pořadí v mapě, licence |
| `manifest.json` | oblast: celá obec Rakovník (12 dlaždic 2,3 × 2,3 km, hranice obce + 100 m), terén DMR 5G |
| `map.json` | oblasti živého 3D a výchozí pohled (zapisuje stavba oblasti) |
| `area.json` | hlavička specialit (modely, stáda, povrchy přibudou jako další soubory) |
| `transit/pid.json` | MHD podle jízdních řádů PID (GTFS, CC BY 4.0) se snímkem v `transit/data/pid.json` |
| `trains/*.json` | všechny vlaky přes Rakovník, linka na každý směr z nádraží (východ, západ, Lubná, Chlum, sever), podklady v `trains/data/` |
| `models/*/` | vlastní 3D modely staveb podle fotek z Wikimedia Commons: radnice, kostel sv. Bartoloměje, Velká zvonice, Pražská a Vysoká brána, nádražní budova, autobusové stanoviště (přístřešky, dlážděné ostrůvky, označníky), odbavovací budova PID a obchody čp. 1867 s Bertíkovou cukrárnou; kulturní stavby: Tylovo divadlo, Kulturní centrum, aquapark s tobogány, hudební pavilon v Čermákových sadech, sokolovna, muzeum T. G. Masaryka a bývalá synagoga (Rabasova galerie); kostely sv. Jiljí a Nejsvětější Trojice, dřevěná zvonice na hřbitově, kaple sv. Jana Nepomuckého a letecký hangár; pomníky a sochy: Mariánský sloup, sloup Panny Marie Bolestné, sv. Vojtěch, T. G. Masaryk (socha a busta), Palacký, Dvořák, Smetana, Havlíček Borovský, Štefánik, gen. Kholl, oběti okupace, padlí rudoarmějci, Sisyfos, Strážkyně pramene a Sedící chlapec; obchody s cedulí z OSM: Coop v Pražské, Coop TIP v Kuštově, dům s pivovarskou prodejnou na Vrchlického náměstí a S1 Center |

Návod pro agenta (instalace, použití, nová verze, kontrola) je v [AGENTS.md](AGENTS.md).

## Verze a instalace

Balíček je npm balíček `@raccoonapps/3dmap-area-rakovnik` (hlavička mapy pod klíčem `3dmap` v `package.json`). Verze jsou tagy
`vX.Y.Z` (semver). Jádro ho má v závislostech svého `package.json` a npm vybere nejvyšší tag v rozsahu:

```
npm install github:raccoonapps/3dmap-area-rakovnik#semver:^1.1   # v jádře: zapíše package.json a package-lock.json
PYTHONUTF8=1 .venv/Scripts/python -m pipeline.packages install    # připojí balíček jako areas/rakovnik/
```

Vývoj: repo vedle jádra a v jádře `packages.local.json` `{"paths": {"rakovnik": "../3dmap-area-rakovnik"}}`, pak `install`.
Nová verze: změny na větvi `release/<název>`, zvyš `version`, merge do `main`, tag `vX.Y.Z`, push i tagu; v jádře
`npm install`. Podrobně `docs/npm-packages.md` v jádře a [AGENTS.md](AGENTS.md).

## Zdroje dat

Jízdní řády © PID (ROPID), otevřená data pod licencí CC BY 4.0 (https://pid.cz/o-systemu/opendata/), oříznuté
na oblast a vzorový týden. Vlaky z celostátního jízdního řádu CIS JŘ (CZPTT, https://portal.cisjr.cz/pub/draha/celostatni/szdc/),
osa trati © přispěvatelé OpenStreetMap (ODbL). Hranice obce © přispěvatelé OpenStreetMap (ODbL). Terén, ortofoto a výšky staveb ČÚZK, budovy a silnice
Overture Maps a OpenStreetMap; uvedení zdrojů ukazuje mapa v patičce.

Složka `iso/` (vyrobí ji `tools/live3d/area_inputs.py rakovnik` v jádře): komíny, potrubí, přechody pro chodce,
odbočovací pruhy, myčky aut a pravidla provozu (semafory, STOP, přednosti) © přispěvatelé OpenStreetMap (ODbL),
zákazy vjezdu a odbočení z Overture Maps, barvy střech z ortofota ČÚZK (CC BY 4.0).
`iso/tree_canopy.json` (vyrobí ho `tools/live3d/tree_canopy.py rakovnik` v jádře, raccoonapps/3dmap#284): stromy
podle skutečnosti, koruny z laseru DMP 1G a DMR 5G a z ortofota ČÚZK (CC BY 4.0), stromy a stromořadí
© přispěvatelé OpenStreetMap (ODbL).
