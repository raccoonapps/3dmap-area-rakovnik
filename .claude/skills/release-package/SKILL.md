---
name: release-package
description: Vydání nové verze balíčku 3D mapy raccoonapps (město 3dmap-area-*, plugin, datový zdroj nebo 3dmap-core-contract). Ukáže, které balíčky mají nevydané změny, navrhne verzi podle semver, připraví větev release/<název>, spustí kontroly, otevře PR, po merge dá tag vX.Y.Z a aktualizuje zámek v jádře. Použij, když uživatel chce vydat, otagovat nebo publikovat balíček, udělat release nebo zjistit, co čeká na vydání.
---

# Vydání balíčku

Tento soubor spravuje raccoonapps/map-ai-notes (`skills/release-package/SKILL.md`), v repech se needituje.
Platí společná pravidla z `.agents/shared-rules.md` a `AGENTS.md` balíčku, které mají přednost.
Komunikuj česky a před každým krokem, který jde ven (push, PR, merge, tag), řekni, co uděláš.

## Balíčky

| repo | druh | id v jádře | kontrola |
|---|---|---|---|
| `3dmap-area-usti` | city | `usti` | z jádra (níže) |
| `3dmap-area-decin` | city + pluginy a zdroje | `decin` | z jádra, pluginy podle jejich `AGENTS.md` |
| `3dmap-area-liberec` | city | `liberec-mesto` | z jádra |
| `3dmap-area-rakovnik` | city | `rakovnik` | z jádra |
| `3dmap-core-contract` | contract (typy, schémata) | – | `npm test` v repu contractu |

Seznam měst platí podle `packages.json` v jádře (`raccoonapps/3dmap`). Nový balíček z něj vezmi, i když tu chybí.
Repa jsou naklonovaná vedle jádra (`../3dmap-area-<id>`). Chybějící naklonuj:
`git clone --filter=blob:none https://github.com/raccoonapps/<repo>.git`.
Na Windows: Python vždy `.venv/Scripts/python` s `PYTHONUTF8=1`, z kořene jádra.

## 1. Přehled: co čeká na vydání

Pro každé repo (nebo jen to, které uživatel jmenoval):

```
git -C ../<repo> fetch --tags --prune origin
git -C ../<repo> describe --tags --abbrev=0 origin/main     # poslední vydání
git -C ../<repo> log --oneline <tag>..origin/main            # nevydané commity
```

Změny jen v souborech pro agenty vydání nepotřebují, protože je čte agent v repu, ne mapa z balíčku. Zjisti, zda
zbude něco jiného:

```
git -C ../<repo> diff --name-only <tag> origin/main -- . ':(exclude)AGENTS.md' ':(exclude)**/AGENTS.md' \
  ':(exclude)CLAUDE.md' ':(exclude).agents' ':(exclude).claude'
```

Ukaž tabulku: repo, poslední tag, verze v `package.json` na `main`, nevydané commity a změněné soubory mimo
soubory pro agenty. Když tento výpis zůstane prázdný, označ repo „není co vydávat“.
Když lokální klon není na `main` nebo má neuložené změny, nesahej na něj a řekni to uživateli.

## 2. Verze

Podle nevydaných commitů navrhni verzi (semver, tag `vX.Y.Z`):

- **oprava** `x.y.Z+1`: opravy dat, textů, chyb bez nové funkce,
- **nová věc** `x.Y+1.0`: nová oblast, model, plugin, zdroj, háček, MHD, vlaky,
- **nekompatibilní** `X+1.0.0`: změna hlavičky nebo struktury, kterou starší jádro nepřečte.
  Pro `0.x` (contract) je nekompatibilní změna nová **minor** verze.

Verzi a důvod ukaž uživateli a počkej na potvrzení. Když tag `vX.Y.Z` už existuje, zastav se: tagy se neposouvají.

## 3. Větev a verze v souborech

```
git -C ../<repo> switch main && git -C ../<repo> pull --ff-only
git -C ../<repo> switch -c release/<krátký-název>
cd ../<repo> && npm version <X.Y.Z> --no-git-tag-version     # package.json (a package-lock.json, pokud je)
```

Má-li repo `CHANGELOG.md` (contract), přidej nahoru sekci `## X.Y.Z` se shrnutím změn ve stylu ostatních záznamů.
Nic dalšího neměň.

## 4. Kontrola

**Město** (z kořene jádra; balíček připojený na lokální klon):

1. V jádře `packages.local.json` (je v `.gitignore`) musí mít `"paths": {"<id>": "../<repo>"}`. Když tam záznam
   chybí, přidej ho a na konci ho vrať do původního stavu.
2. Spusť:
   ```
   PYTHONUTF8=1 .venv/Scripts/python -m pipeline.packages install
   PYTHONUTF8=1 .venv/Scripts/python -m pipeline.packages check
   PYTHONUTF8=1 .venv/Scripts/python -m pipeline.specials check <id>
   PYTHONUTF8=1 .venv/Scripts/python -m pipeline.area check
   PYTHONUTF8=1 .venv/Scripts/python -m contract.check areas/<id>/package.json
   ```
3. Pluginy a zdroje v balíčku (`plugins/*`, `sources/*`) zkontroluj podle jejich vlastního `AGENTS.md`.

**Contract:** v repu `npm install` a `npm test`.

Kontroly v prohlížeči nespouštěj, pokud o ně uživatel výslovně nepožádá. Když kontrola selže, zastav se a ukaž
výstup. Chybu, kterou vydání nezpůsobilo (je na `main` i bez změny verze), uživateli popiš a zeptej se, zda pokračovat.

## 5. Commit, PR a merge

```
git -C ../<repo> add -A && git -C ../<repo> commit -m "<X.Y.Z>: <shrnutí česky>"
git -C ../<repo> push -u origin release/<krátký-název>
```

PR do `main` s názvem `<X.Y.Z>: <shrnutí>` a popisem: co se mění, proč tahle verze, výsledky kontrol.
Bez `gh` otevři PR přes `https://github.com/raccoonapps/<repo>/compare/main...release/<krátký-název>`.
Merge (squash) až na pokyn uživatele; větev se po merge smaže sama.

## 6. Tag

Po merge:

```
git -C ../<repo> switch main && git -C ../<repo> pull --ff-only
grep '"version"' ../<repo>/package.json          # musí být X.Y.Z
git -C ../<repo> tag v<X.Y.Z>
git -C ../<repo> push origin v<X.Y.Z>
git -C ../<repo> branch -D release/<krátký-název>
```

Tag vždy na commit v `main` po merge, nikdy na větev před merge. Nikdy `--force` a nikdy nemaž ani neposouvej
existující tag.

## 7. Jádro

Jádro (`raccoonapps/3dmap`) se o nové verzi dozví jedním ze dvou způsobů. Zjisti, který platí na `main` jádra:

- **npm:** `package.json` jádra má v `dependencies` `@raccoonapps/<repo>`. Pak v jádře na větvi
  `release/<id>-<X.Y.Z>` uprav rozsah (jen u nové major verze, jinak stačí), `npm install`, commit
  `package.json` a `package-lock.json`, PR.
- **zámek:** jinak jádro čte `packages.json` a `packages.lock.json`. Pak v jádře na větvi `release/<id>-<X.Y.Z>`:
  ```
  PYTHONUTF8=1 .venv/Scripts/python -m pipeline.packages update <id>
  PYTHONUTF8=1 .venv/Scripts/python -m pipeline.packages install
  PYTHONUTF8=1 .venv/Scripts/python -m pipeline.packages check
  ```
  a commit `packages.lock.json`, PR.

Když `check` po aktualizaci selže na formátu hlavičky (například `kind None, ve složce areas/ čekám 'city'`), jádro
tenhle formát balíčku ještě neumí. Změnu zámku vrať, PR v jádře neotevírej a uživateli řekni, že vydání balíčku je
hotové, ale jádro zůstává na staré verzi, dokud nepřijme podporu nového formátu.

Contract se do jádra nepropisuje automaticky (jádro má vlastní kopii v `contract/`). Po vydání contractu jen řekni
uživateli, že jádro ani balíčky nové typy nepoužívají, dokud je někdo nepřevezme.

## 8. Shrnutí

Na konci řekni: repo, nová verze a tag, odkazy na PR (balíček, případně jádro), výsledky kontrol a co zůstalo
nehotové (například jádro na staré verzi).

## Pravidla

- Commity, PR, tagy a popisy vydání bez zmínek o AI (žádné `Co-Authored-By`, „Generated with…“).
- Jedno vydání = jeden balíček; víc balíčků vydávej po jednom, každý se svým potvrzením verze.
- Do vydání nepatří hotové dlaždice, stažená data, fotky ani tajemství.
- Nevydávej, když `main` balíčku nemá nic k vydání nebo když uživatel verzi nepotvrdil.
