// Ostrum on Ignis: fortress/bastion loot backup for when ore veins are thin on sky islands.
//
// PORT NOTE: LootJS 3.7 removed `event.addLootTableModifier(...)`. The 3.x shape is
// LootJS.lootTables(e => ...) with an explicit pool. See books.js for the same note.
//
// SCOPING NOTE: every binding inside the loop is `var`, not `const`. In this KubeJS/Rhino build a
// nested-block `const` that a nested function closes over throws
//   "TypeError: redeclaration of var <name>"
// on the first pass. The closure here is `pool => pool.addEntry(loot)`. The error named `tableId`
// because that is the first const in the block, but `loot` was the captured one - so as consts this
// aborted the whole function on the first table and raw_ostrum reached 1 nether pool out of 3,
// with KubeJS still reporting a clean script load. Repro: tools/lint-kubejs-rhino.mjs.

function skyloreOstrumLoot(event) {
	const tables = {
		'minecraft:chests/nether_bridge': { chance: 0.32, count: 2 },
		'minecraft:chests/bastion_bridge': { chance: 0.22, count: 1 },
		'minecraft:chests/bastion_treasure': { chance: 0.28, count: 3 }
	}

	const ids = Object.keys(tables)
	let added = 0
	for (let i = 0; i < ids.length; i++) {
		var tableId = ids[i]
		var cfg = tables[tableId]
		try {
			var loot = cfg.count > 1
				? LootEntry.of(Item.of('ad_astra:raw_ostrum', cfg.count)).randomChance(cfg.chance)
				: LootEntry.of('ad_astra:raw_ostrum').randomChance(cfg.chance)
			event.getLootTable(tableId).createPool(pool => pool.addEntry(loot))
			added++
		} catch (err) {
			console.warn(`[Skylore] ignis_loot: could not add ostrum to ${tableId}: ${err}`)
		}
	}
	console.info(`[Skylore] ignis_loot: raw_ostrum into ${added} nether loot pools`)
}

LootJS.lootTables(event => skyloreOstrumLoot(event))
