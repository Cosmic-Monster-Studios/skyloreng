# Skylore changelog

## 0.1.1 (2026-10-09)

Test build. 245 CurseForge mods plus 10 bundled jars.

- Pack keybinds now ship as defaults through the new Default Options mod. ` (grave) opens the AR Menu and nothing else is bound to it; your own rebinds are kept on updates.
- Keybind clean-up: R is only reload, and no two keybinds clash anymore. Menus that fought over keys (shader packs, skill tree, origin, curios, radio, Cyber Eyes and more) are unbound and opened from the AR Menu. Armor, curio and spell abilities moved to Alt+key; tool, vehicle and camera controls moved to Ctrl+key. Full list in KEYBINDS-0.1.1.md.
- AR Menu: every submenu has a Back button, plus new slices for the Ars Nouveau spell book, Toggle Shaders, the Mekanism and Neo Vitae HUDs, Physics Goggles and Butchery masks.
- Removed CraftPresence (and UniLib, its library). It opened its settings on ` alongside the AR Menu.
- Removed Distant Horizons.
- Quest Queen 1.1.214: works with the StageLock stage mod (the renamed Progression mod, with ProgressiveStages still supported), plus the web editor, quest logic and book fixes from the 2026-10-08 test pass.
- Skylore Islands (still 1.0.65, rebuilt from the latest code): structure support legs no longer hang below structures into open void, worldgen and fluid ticks are faster, and crash island leases, respawns and the world seed lifecycle are fixed.
- Added Skylore Structures 0.1.0: 31 structures (Survivor Shelter, Crashed Main Ship, Relay Tower, Void Altar and more) placed with terrain checks, with lectern journals and loot.

## 0.1.0 (2026-10-06)

First CurseForge build. NeoForge 21.1.252, Minecraft 1.21.1, 247 CurseForge mods plus 9 bundled jars.

### Modpack

- Mod list rebuilt from the Skylore Dev instance (247 CurseForge mods, was 246).
- JEI replaced by EMI, with Too Many Recipe Viewers bundled so JEI-only mods keep their recipe pages.
- Removed Healing Campfire, Open Loader, LDLib and SpectrumJEI.
- Added Create Aeronautics: Toolgun, Bug's Life, Nether Descent, Oh The Biomes We've Gone, Oh The Trees You'll Grow and Voxy Server Side.
- Pinned YUNG's Better Dungeons, YUNG's Better Strongholds and TerraBlender to their NeoForge projects, so CurseForge doesn't install two copies.
- Updated 27 mods, including Ars Nouveau 5.13.3, Spectrum 1.12.9, Modern Industrialization 2.5.9, TaCZ hotfix r7, TaCZ Turrets 3.0.0, Easy NPC 7.14.0, Neo Vitae 1.1.32, ProgressiveStages 3.0.6 and the Sophisticated Storage, Core and Backpacks set.
- Bliss shaders now ship in the pack's files instead of the mod list.
- New players get a Yas Queen energy gun with 48 energy cells on first join.
- Spawn-island chests that place empty are filled with a starter ore stash (iron, copper, gold, zinc, coal, Create goggles), and the island spawn structure was updated.
- New players get a one-time tip that the grave key (`) opens the AR Menu and R reloads a held gun. The first Crash Landing quest says the same.
- The Armorer licence no longer locks all TaCZ ammo, which had also locked the starter energy cells and the Crash Landing ammo reward.
- Login chat no longer shows ads and notices from Makeship, Ars Nouveau, Toolgun, Enhanced Celestials and Neo Vitae.
- Ars Nouveau no longer gives a Starbuncle plush on first join. Ars, Butchery, Modern Industrialization and the Academy Primer no longer hand out guide books on first join.
- Every origin's selection screen lists its abilities and stats.
- Tenebris's Unbecoming ability now tints the screen while it is active.
- Origins that raise max health now apply it on relog, and Fortis and Teknari keep their bonus health after a relog.
- The Engineer skill tree moved to the Skylore namespace.
- Added Viridis, the Spectrum fox contact (an Easy NPC preset).
- The AR Menu's shader buttons work again, the old Profession Skills button is gone, and a Skill Tree button and admin shortcuts (Day, Clear Weather, Flight x20) were added.
- New configs ship for Ars Nouveau, Butchery and Modern Industrialization.

### Quest Queen (1.1.211)

- Quest card redesigned as a ledger: a state-coloured rail, task rows reading verb, dotted leader and count, and rewards and buttons in one footer.
- The dotted leaders fill in as each task progresses.
- Chapter board tiles match the card, with progress bars, a CLAIM chip on quests with rewards waiting, and dimmed locked tiles.
- The sidebar shows done/total, a badge for rewards to claim and a progress bar for each chapter, plus a book-wide total.
- New animations: progress bars ease, CLAIM glints, claimed rewards fly to the sidebar, and new tiles fade in. The effects toggle turns them all off.
- CLAIM ALL claims every ready reward in the open chapter.
- Item and tag tasks show live counts (7/16) instead of 0 until complete, and count the whole team's inventory together.
- Search covers every chapter, skips locked chapters, and no longer reveals hidden quests.
- Teams now come from FTB Teams (your party, or your personal team). Quest Queen's own team commands are removed, and old progress moves over once.
- Fixed claims that could grant a reward twice when one reward failed.
- `/questqueen trigger` and `/questqueen dialog` now require permission level 2. Editor saves also require it, and grant-all is op-only.
- Fixed stat tasks resetting on relog, interactions counting twice, advancement-gated chapters staying locked, and large chapter saves disconnecting the author.
- Fixed the shader and Distant Horizons terrain drawing over everything after closing the book.
- The book key no longer closes the book while typing in search.
- Removed the in-book editor. The web editor now handles editing, and it was redesigned with its startup crash fixed.
- The web editor bridge now refuses requests from other sites and oversized uploads.
- Works in any modpack: chapters follow datapack priority, and task items open in EMI, REI or JEI.

### Skydock (0.1.0-alpha.1)

- First release of the airship mod: dock controllers in four tiers (Scout, Brig, Cruiser, Dreadnought), lift cells, four engine tiers, helm controls, cruise, crew seats, mooring clamps and redocking.
- Third-person ship camera: F5 at the helm or in a seat frames the whole hull, and scroll or =/- zooms.
- All 12 built-in ship patterns redesigned.
- Crashes above 3 blocks per second break hull blocks and hurt creatures in the way. Turn this off with `/gamerule skydockCollisionDamage false`.
- Performance work: meshes build in the background, and collision checks, refreshes and position syncs cost less.
- New ship save format. Older saves still load.
- Fixed assembly continuing when blocked, berth settling, and the bed and respawn anchor guard. The HUD now hides with F1/F3.

### Skylore Bosses (0.1.0)

- First release, with the Act V finale boss Matris Calyx, the Parasite Mother.
- Requires Architectury API and GeckoLib. If Immortuos Calyx is installed, it drives the boss's infection clock.

### Also bundled

- Skylore Islands 1.0.65, Skylore Origins Screen 1.0.0, Skylore Implants 0.2.0 and TaCZ Space Gats 0.1.0. Their source isn't in the project's repositories, so their changes aren't listed here.
