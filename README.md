# Skylore

CurseForge modpack for Minecraft **1.21.1** / NeoForge. This repo is shaped like a CurseForge export zip: `manifest.json` + `overrides/`.

## Open in CurseForge

1. Zip the repo root (must include `manifest.json` and `overrides/` at the top level of the zip).
2. In CurseForge App: **Create custom profile** → **Import** / create from zip.
3. CurseForge downloads every mod listed in `manifest.json`, then copies `overrides/` onto the instance (configs, KubeJS, Patchouli books, and first-party jars under `overrides/mods/`).

First-party jars that are not on CurseForge (QuestQueen, Skylore Islands, etc.) are **not** stored in this repo. Drop them into the instance `mods/` folder (or a local `overrides/mods/` before zipping) yourself. Everything on CurseForge is pinned in `manifest.json`.

## Layout

```
manifest.json      # CurseForge mod list (projectID + fileID)
modlist.html       # human-readable mod list
overrides/
  kubejs/
  config/
  defaultconfigs/
  patchouli_books/
  shaderpacks/
  minemenu/
  mods/            # empty in git — add local-only jars when packaging
```
