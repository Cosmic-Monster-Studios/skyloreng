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

## Import as a CurseForge pack zip

1. Zip the repo root so `manifest.json` and `overrides/` are at the top level of the zip (do not include `local-mods/` or `.git`).
2. CurseForge App → create/import from zip.
3. CurseForge downloads every mod in `manifest.json`, then applies `overrides/`.
4. Manually add first-party jars from your machine’s `local-mods/` into the new instance `mods/` folder (or run `sync-to-dev.mjs` against that instance).

## Refresh the mod manifest from Dev

After changing mods in the CurseForge App on Dev:

```bash
node scripts/generate-cf-manifest.mjs
node scripts/sync-to-dev.mjs
```
