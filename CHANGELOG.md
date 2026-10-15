# Skylore changelog

Pack `0.1.21.1-dev+2026-10-15` · Minecraft 1.21.1 · NeoForge 21.1.256. Mod versions match the Skylore Dev 1.21 instance.

## Pack

- Black box: the crash-site black box now also holds a Photon Peacemaker (loaded) and 24–30 Hi-Energy Cells, on top of the existing survival supplies.
- Starting inventory is now empty. Removed the Yas Queen + energy-cell login kit, and turned off Block Pack's first-join Guide Book and Workbench.
- Default keybinds now follow the dev instance. Added bindings for Curios (`;`), FTB map (`F4`), Iron's spell wheel (`Right Shift`), Cyberware menu (`Page Up`), plane dismount (`Right Alt`) and plane mouse control (`Page Down`, off the AR menu key).
- Progression moved from ProgressiveStages to StageLock: stage files, origin stage sync, `crash_survivor` start stage.
- New quest chapters: Glow Fields, Spore Sorcery. Existing chapters re-marked up for the new QuestQueen rendering.
- Tenebris origin gains Lone Strain, Night Hunter, Spore Siphon and Sun-Scorched powers; other origins and powers rebalanced.
- Origins skill tree and story advancements updated.
- Login ad suppression (client) and Ars Nouveau promo/plush strip.
- Added Default Options so first-install keybinds and settings apply without overwriting existing players.

## First-party mods

### QuestQueen 1.1.223
- Quest book can be driven from the keyboard.
- Recipes draw in descriptions; description items are clickable; tasks can show display items.
- Quest cards show what they unlock.
- Advancement tasks are explained on hover; pinned quest moved and detailed; inventory button added.
- Command rewards get their own icon, name and description.
- Chapter intro text scrolls; advancement tasks are labelled ADVANCEMENT.
- Mouse wheel zooms toward the cursor; claimable tiles stand out; obtain verb renamed OBTAIN; 32 px zoom rung.
- Rich, scrollable, expandable quest descriptions.
- Follows StageLock (was Progression).

### StageLock 0.1.1
- Stage-based progression gating for NeoForge 1.21.1; replaces ProgressiveStages. Now on CurseForge.

### Skylore Islands 1.0.65
- Black box crash site with wreck containers and a flight log.
- Fixes for crash-island leases, respawn handling and world seed lifecycle.
- Faster worldgen and fluid ticks.
- Structure support legs are stripped below structures in open void.

### Skylore Structures 0.1.0
- Terrain-checking structure type; all planned structures added with custom blocks.
- Bigger builds with supports and per-theme generators; reachable loot and lectern journals.
- Iron builds replaced with concrete and deepslate; outbuildings and rooms added to every structure.

### Skylore Origins Screen 1.0.1
- 1.0.0 → 1.0.1.

### Skylore Implants 0.2.0 (1.21.1 fix)
- 1.21.1 fix build.

### Space Gats (TACZ pack) 0.1.0
- Photon Peacemaker is in the black box; energy cells drop from dungeon chests and cyber mobs.

### Unchanged
- Skylore Bosses 0.1.0, Skydock 0.1.0-alpha.1, Bugslife 1.0.2.

## Third-party mods

### Updated
- Amendments 2.1.10 → 2.1.11
- Ars Nouveau 5.13.2 → 5.13.3
- Butchery 5.2 → 5.3.1
- Chaos Moon 2 1.0.1 → 1.0.2
- Collective 8.40 → 8.52
- Connectivity 7.6 → 7.7
- CorgiLib 5.0.0.9 → 5.0.0.10
- Create Aeronautics x Curios API Compat 2.2 → 2.3
- Create Aeronautics: Gadgets & Gizmos 1.2.5 → 2.0-prerelease
- Create Crafts & Additions 1.7.1 → 1.7.2
- Create: AeroPortals 1.3.3 → 1.3.4
- Create: Central Kitchen 2.6.2 → 2.6.2b
- Easy NPC Core and Config UI 7.12.1 → 7.15.0
- Entity Culling 1.11.2 → 1.11.3
- Entity Texture Features 7.2.4 → 7.2.5
- Extended Industrialization 1.16.2 → 1.16.4
- Extreme Sound Muffler 3.56 → 3.57
- FTB Library 2101.1.36 → 2101.1.37
- ImmediatelyFast 1.6.14 → 1.6.15
- Immersive Aircraft 1.5.2 → 1.6.0
- Man of Many Planes 0.2.2 → 0.2.3
- MI Tweaks 1.9.5 → 1.9.6
- Modern Industrialization 2.5.8 → 2.5.10
- ModernFix 5.27.24 → 5.27.26
- Moonlight Lib 3.7.0 → 3.7.2
- Neo Vitae 1.1.29 → 1.1.38
- Scannable 1.8.0 → 1.8.1
- Sophisticated Backpacks 3.26.5 → 3.26.12
- Sophisticated Core 1.5.2 → 1.5.12
- Sophisticated Storage 1.6.0 → 1.6.6
- Spectral Decorations 1.10.0 → 1.10.1
- Spectrum 1.12.7 → 1.12.9
- Supplementaries 3.9.9 → 4.0.1
- TACZ NeoForge Port 1.1.8 hotfix-r6 → hotfix-r7
- TACZ Turrets 2.0.0 → 3.0.0
- Tesseract API 1.12.16 → 1.12.18

### Added
- Birds, Block Pack, Boids, Default Options, EMI, EMI Loot, Fast Noise, MmmMmmMmmMmm (Target Dummy), Mob Dismemberment, Nether Descent, Oh The Biomes We've Gone, Oh The Trees You'll Grow, Open Together, Puzzles Lib, Sophisticated Sorter, spark, Vein Mining, YUNG's Better Dungeons, YUNG's Better Strongholds, Create Aeronautics: Toolgun, StageLock.

### Removed
- Better Combat, Born in Chaos (+ Jade compat), Critical Strike, Distant Horizons, Healing Campfire, JEI (EMI replaces it), LDLib, Open Loader, ProgressiveStages, Ranged Weapon API, Scaling Difficulty, SpectrumJEI, Spell Engine, Spell Power Attributes, TaCZ Tweaks, TaCZ addon, TaCZ Creative Supplement.

### Held back on purpose
- Cultural Delights stays at 0.18.1 and Cook's Collection at 0.6.1. Cultural Delights 0.19.2 hangs the loading bar with SecurityCraft.
