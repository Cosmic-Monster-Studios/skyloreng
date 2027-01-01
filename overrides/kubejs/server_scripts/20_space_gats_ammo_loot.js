// Space Gats cells and gizmos in dungeon chests, and cells as rare drops from cyber mobs.
//
// Cells come full and can be charged again, so one is worth a lot more than a handful of rounds: counts stay small.
// Global loot modifiers apply to Lootr chests too. Each cell rolls on its own. Chances are per chest opened (per kill
// for the mob drops). Ooze Cells do not drop from cyber mobs.

var SPACE_GATS_CELLS = [
	{ id: 'spacegats:energy_cell', chest: 0.12, chestCount: [1, 2], mob: 0.05 },
	{ id: 'spacegats:hi_energy_cell', chest: 0.08, chestCount: [1, 2], mob: 0.03 },
	{ id: 'spacegats:plasma_cell', chest: 0.06, chestCount: [1, 1], mob: 0.02 },
	{ id: 'spacegats:gamma_cell', chest: 0.06, chestCount: [1, 1], mob: 0.02 },
	{ id: 'spacegats:ooze_cell', chest: 0.04, chestCount: [1, 1], mob: 0 },
	{ id: 'spacegats:dark_matter_cell', chest: 0.02, chestCount: [1, 1], mob: 0.008 }
]

// One gizmo out of the table skylore:chests/common_gizmo.
var COMMON_GIZMO_CHANCE = 0.04

// Dungeon-style chests: vanilla dungeons and ruins plus the structure mods in the pack.
// Village houses and plain shipwreck supplies are left alone.
var DUNGEON_CHESTS = /^(minecraft:chests\/(simple_dungeon|abandoned_mineshaft|stronghold_.*|desert_pyramid|jungle_temple|nether_bridge|bastion_.*|ancient_city.*|end_city_treasure|woodland_mansion|pillager_outpost|buried_treasure|ruined_portal|trial_chambers\/.*)|betterdungeons:.*|betterstrongholds:.*|dungeons_arise:.*|cataclysm:.*|skylore_structures:.*|towns_and_towers:.*|abandoned_watchtowers:.*|castle_in_the_sky:.*)$/

var CYBER_MOBS = [
	'cyber_ware_port:cyber_zombie',
	'cyber_ware_port:cyber_skeleton',
	'cyber_ware_port:cyber_creeper',
	'cyber_ware_port:cyber_wither_skeleton'
]

LootJS.modifiers(event => {
	for (var i = 0; i < SPACE_GATS_CELLS.length; i++) {
		var cell = SPACE_GATS_CELLS[i]
		try {
			event
				.addTableModifier(DUNGEON_CHESTS)
				.randomChance(cell.chest)
				.addLoot(LootEntry.of(cell.id).setCount([cell.chestCount[0], cell.chestCount[1]]))
			if (cell.mob > 0) {
				event
					.addEntityModifier(CYBER_MOBS)
					.randomChance(cell.mob)
					.addLoot(LootEntry.of(cell.id))
			}
		} catch (err) {
			console.warn('[Skylore] space_gats_ammo_loot: ' + cell.id + ' failed: ' + err)
		}
	}
	event
		.addTableModifier(DUNGEON_CHESTS)
		.randomChance(COMMON_GIZMO_CHANCE)
		.addLoot(LootEntry.reference('skylore:chests/common_gizmo'))
	console.info('[Skylore] space_gats_ammo_loot: ' + SPACE_GATS_CELLS.length + ' cells into dungeon chests and cyber mob drops')
})
