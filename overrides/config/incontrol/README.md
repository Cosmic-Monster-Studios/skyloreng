# InControl spawn rules — Skylore

These files are synced to the instance by `tools/sync-instances.ps1` (`config\incontrol`).
They were previously **not** in the sync allowlist, so the instance shipped an empty
`spawn.json` (`{}`) and none of these rules ever ran.

Keep the `.json` files free of comments — InControl parses them strictly. Reasoning lives here.

## `spawn.json`

Rule order matters; the last rule is the catch-all.

| # | Dimension | Match | Result | Why |
|---|-----------|-------|--------|-----|
| 1 | overworld | `maxheight: 56` | deny | **Re-tuned from 44.** Atmos islands sit at Y=60..260 (`skylore_islands-server.toml`: `minIslandAltitude = 60`), in 512-block cells with void between them. The old cap of 44 was written for a sea-level world and sat *below* every island, so it denied nothing that mattered. 56 sits just under the lowest island surface: it clears the void without touching a single island top. |
| 2 | overworld | `minheight: 286` | deny | Above the highest island band (`maxIslandAltitude = 260`). Keeps hostiles out of the empty sky. |
| 3 | overworld | hostile + block below is air/cave_air/void_air | deny | The rule that stops mobs generating on island **undersides** and in the void between cells. |
| 4 | overworld | hostile + block above is `#minecraft:leaves` | deny | No hostiles standing directly on foliage. |
| 5 | overworld | hostile, mincount 55 per player | deny | Islands are cramped; without a cap one dark cell stacks a whole night of spawns. |
| 6 | overworld | passive, mincount 30 per player | deny | Keeps island animal farms from becoming a lag source. |
| 7 | the_nether | hostile + air below | deny | Ignis **is** `minecraft:the_nether` (Ad Astra T1 rocket target). Islands only generate nether sky-islands there, so air-below-feet applies identically. |
| 8 | the_nether | hostile, mincount 40 per player | deny | Per-player cap on Ignis. |
| 9 | — | (no match) | default | Vanilla behaviour. |

### Not yet covered
Mobs spawning *inside* island interiors (caves under a generated island) are still governed by
vanilla light rules. Rule 3 only catches the case where the spawn block has air directly beneath
it, which is the sky-island failure mode.

## `phases.json` / `spawner.json`

Both empty (`[]`). Phases would gate rules on game stages — worth revisiting now that
ProgressiveStages owns progression, but nothing depends on them today.

## Verifying

After a sync and a launch, the instance file should be identical to the repo copy:

```powershell
(Get-FileHash 'G:\Minecraft\Projects\Skylore\pack\config\incontrol\spawn.json').Hash
(Get-FileHash 'G:\Minecraft\New folder\Instances\Skylore Dev 1.21\config\incontrol\spawn.json').Hash
```
