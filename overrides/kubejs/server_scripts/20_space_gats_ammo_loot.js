// Space Gats energy cells in dungeon chests, and as rare drops from cyber mobs.
//
// Space Gats ammo is one item, tacz:ammo, told apart by custom_data AmmoId. Global loot
// modifiers apply to Lootr chests too. Each cell rolls on its own: cheaper cells are common,
// dark matter is rare. Chance values are per chest opened (per kill for the mob drops).

var SPACE_GATS_CELLS = [
	{ id: 'spacegats:energy_cell', chest: 0.12, chestCount: [4, 12], mob: 0.05 },
	{ id: 'spacegats:hi_energy_cell', chest: 0.08, chestCount: [3, 8], mob: 0.03 },
	{ id: 'spacegats:plasma_cell', chest: 0.06, chestCount: [2, 4], mob: 0.02 },
	{ id: 'spacegats:gamma_cell', chest: 0.06, chestCount: [8, 24], mob: 0.02 },
	{ id: 'spacegats:dark_matter_cell', chest: 0.02, chestCount: [1, 3], mob: 0.008 }
]

// Dungeon-style chests: vanilla dungeons and ruins plus the structure mods in the pack.
// Village houses and plain shipwreck supplies are left alone.
var DUNGEON_CHESTS = /^(minecraft:chests\/(simple_dungeon|abandoned_mineshaft|stronghold_.*|desert_pyramid|jungle_temple|nether_bridge|bastion_.*|ancient_city.*|end_city_treasure|woodland_mansion|pillager_outpost|buried_treasure|ruined_portal|trial_chambers\/.*)|betterdungeons:.*|betterstrongholds:.*|dungeons_arise:.*|cataclysm:.*|skylore_structures:.*|towns_and_towers:.*|abandoned_watchtowers:.*|castle_in_the_sky:.*)$/

var CYBER_MOBS = [
	'cyber_ware_port:cyber_zombie',
	'cyber_ware_port:cyber_skeleton',
	'cyber_ware_port:cyber_creeper',
	'cyber_ware_port:cyber_wither_skeleton'
]

function cellStack(id, count) {
	return Item.of('tacz:ammo[minecraft:custom_data={AmmoId:"' + id + '"}]', count)
}

LootJS.modifiers(event => {
	for (var i = 0; i < SPACE_GATS_CELLS.length; i++) {
		var cell = SPACE_GATS_CELLS[i]
		try {
			event
				.addTableModifier(DUNGEON_CHESTS)
				.randomChance(cell.chest)
				.addLoot(LootEntry.of(cellStack(cell.id, 1)).setCount([cell.chestCount[0], cell.chestCount[1]]))
			event
				.addEntityModifier(CYBER_MOBS)
				.randomChance(cell.mob)
				.addLoot(LootEntry.of(cellStack(cell.id, 1)).setCount([1, 3]))
		} catch (err) {
			console.warn('[Skylore] space_gats_ammo_loot: ' + cell.id + ' failed: ' + err)
		}
	}
	console.info('[Skylore] space_gats_ammo_loot: ' + SPACE_GATS_CELLS.length + ' cells into dungeon chests and cyber mob drops')
})
