# Skylore

CurseForge modpack for Minecraft **1.21.1** / NeoForge.

This repo is the source of truth in **CurseForge export shape** (`manifest.json` + `overrides/`). Develop here, push to GitHub, and sync onto your local Dev instance for a playable build.

## Layout

```
manifest.json       # CurseForge mods (projectID + fileID)
modlist.html        # human-readable mod list
overrides/          # applied onto the instance after CF downloads mods
  kubejs/
  config/
  defaultconfigs/
  patchouli_books/
  shaderpacks/
  minemenu/
  mods/             # empty in git (first-party jars live in local-mods/)
scripts/
  sync-to-dev.mjs           # deploy repo → local Dev instance
  generate-cf-manifest.mjs  # rebuild manifest.json from the live Dev instance
  build-cf-zip.mjs          # build dist/Skylore-<version>.zip for CurseForge import
  export-keybinds.mjs       # pack-default keybinds from Dev's options.txt
  build-server-pack.mjs     # build dist/Skylore-Server-<version>.zip for a dedicated server
server/             # server pack templates, client-only mod list, mod download lock
local-mods/         # NOT in git — first-party jars (QuestQueen, Islands, …)
```

## Local Dev workflow

1. Edit pack content under `overrides/` (and regenerate `manifest.json` when the mod list changes).
2. Put first-party jars that are **not** on CurseForge into `local-mods/` on this machine only.
3. Deploy onto **Skylore Dev 1.21**:

```bash
node scripts/sync-to-dev.mjs
# preview only:
node scripts/sync-to-dev.mjs --dry-run
```

That script:

- Mirrors `overrides/{kubejs,config,defaultconfigs,patchouli_books,shaderpacks,minemenu}` onto the instance (repo wins; extras in those folders are removed).
- Makes `mods/` match `manifest.json` jars (downloads missing CurseForge jars, removes jars that are not listed).
- Always overwrites instance jars from `local-mods/` (first-party / non-CF).
- Does **not** touch `options.txt`, `saves/`, or logs.
- Shaders and other non-jar assets belong under `overrides/` (e.g. `overrides/shaderpacks/`), not in `manifest.json`.

Default instance path: `/mnt/storage/CF/Instances/Skylore Dev 1.21`  
Override with `SKYLORE_DEV_INSTANCE=/path/to/instance`.

4. Push to GitHub when ready (`main` is the CurseForge-format pack only — no jars).

## Keybinds

The pack's default keybinds ship in `overrides/config/defaultoptions/keybindings.txt` and are applied by the Default Options mod (in `manifest.json`). Each line becomes that keybind's default, so a new player gets it on first launch, Controls → Reset uses it, and on a pack update it moves any keybind the player hasn't changed. Keybinds a player has rebound are never touched. A bare `options.txt` in overrides is deliberately not used: CurseForge would overwrite every player's settings with it on each update.

Set the binds you want in the Dev instance, then:

```bash
node scripts/export-keybinds.mjs          # copy Dev's options.txt keybinds into the file
node scripts/export-keybinds.mjs --check  # validate only
```

The ` (grave) key belongs to the AR Menu (EZ Actions, `key.ezactions.open`) and R belongs to TACZ reload. `keybinds/rules.txt` holds the pack's conflict fixes (menus unbound and opened from the AR Menu, abilities on Alt+key, tool and vehicle controls on Ctrl+key); the export applies it on top of Dev's binds, then unbinds anything else on ` or R. `build-cf-zip.mjs` runs the export (when Dev is present) and refuses to build if a rule is broken or Default Options is missing from the manifest.

To check for clashes after adding mods, run the **Keybind dump** workflow. It launches the packaged zip from the `ci-pack` branch in GitHub Actions and writes every registered keybind to `keybind-dump/keybinds.txt` on the `ci-reports` branch.

Every AR Menu submenu starts with a Back slice (`scripts/ezactions-back-buttons.mjs`, also run by the build); `/skylore_radial_back` in `kubejs/client_scripts/ezactions_back.js` does the navigation.

## Build a CurseForge pack zip

```bash
node scripts/build-cf-zip.mjs
# jars somewhere other than local-mods/:
SKYLORE_LOCAL_MODS=/path/to/jars node scripts/build-cf-zip.mjs
```

This writes `dist/Skylore-<version>.zip` with `manifest.json`, `modlist.html` and `overrides/` at the top level, and copies the first-party jars from `local-mods/` into `overrides/mods/` (Marionette and other test jars are skipped). Import it with CurseForge App → Create Custom Profile → Import; CurseForge downloads every mod in `manifest.json`, then applies `overrides/`.

A zip with bundled jars imports fine in the app, but a public CurseForge upload only accepts mods that are on CurseForge, so each first-party mod has to be published there and added to `manifest.json` before the pack itself can be uploaded.

## Refresh the mod manifest from Dev

After changing mods in the CurseForge App on Dev:

```bash
node scripts/generate-cf-manifest.mjs
node scripts/sync-to-dev.mjs
```

Set `SKYLORE_PACK_VERSION=0.1.1` (for example) when regenerating for a release; without it the version already in `manifest.json` is kept.

## Build a dedicated server pack

```bash
node scripts/build-server-pack.mjs
# CurseForge jars somewhere other than the Dev instance's mods/:
SKYLORE_SERVER_JARS=/path/to/jars node scripts/build-server-pack.mjs
```

This writes `dist/Skylore-Server-<version>.zip`, a self-contained server: the start scripts and installer from `server/`, the server-side overrides (`config`, `defaultconfigs`, `kubejs` without `client_scripts`, `patchouli_books`), the first-party jars from `local-mods/`, and every CurseForge mod in `manifest.json` except the client-only ones in `server/client-only.json`. The CurseForge jars are copied from the Dev instance's `mods/` (`SKYLORE_SERVER_JARS` overrides the path). On the server, `start.sh` / `start.bat` runs `java Install.java` once to install NeoForge, then starts the server. `skylore-mods.tsv` lists each mod's hash and download URL, so the installer can re-download a missing jar. See `server/README.md` for the server owner's steps.

`server/mods.lock.json` holds each mod's file name, SHA-1 and download URL. The script refreshes it from the Dev instance's `minecraftinstance.json` when it is present (`SKYLORE_DEV_INSTANCE` overrides the path); commit the refreshed lock with the manifest. When a mod is added to the pack, decide whether it belongs in `server/client-only.json`.
