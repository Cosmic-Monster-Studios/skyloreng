// kubejs/startup_scripts/story_blocks.js
// Story blocks. Recipes: data/skylore/recipe/subspace_transmitter.json
// and sighting_post.json. Quests prove them with placed_block advancements in
// data/skylore/advancement/logged/ (subspace_transmitter, sighting_post, above_the_clouds) and with clicks.

// A click on a block aboard a launched Skydock ship goes straight to the block, without the click event QuestQueen counts.
// The block itself stands in the shipyard then, so it isn't found where the click says it is. The story blocks report
// that click; QuestQueen counts every other one itself.
function countClicksAboard(builder, id) {
	return builder.rightClick(event => {
		try {
			var level = event.player.level
			var pos = event.hitResult.blockPos
			if (level.isLoaded(pos) && level.getBlock(pos).id == id) return
			Java.loadClass('dev.aof.questqueen.api.QuestQueenApi')
				.progressTasks(event.player, 'interact_block', task => String(task.blockId().orElse(null)) == id, 1)
		} catch (e) {
			console.error('[Skylore] story blocks: a click aboard a ship was not counted: ' + e)
		}
	})
}

StartupEvents.registry('block', event => {
	// Crash Landing: the distress transmitter. It is never answered (No Reply).
	countClicksAboard(event.create('skylore:subspace_transmitter'), 'skylore:subspace_transmitter')
		.displayName('Sub-Space Transmitter')
		.soundType('copper')
		.hardness(3.0)
		.resistance(6.0)
		.requiresTool(true)
		.tagBlock('minecraft:mineable/pickaxe')
		.parentModel('minecraft:block/cube_bottom_top')
		.textures({ side: 'minecraft:block/exposed_cut_copper', top: 'minecraft:block/copper_bulb_lit_powered', bottom: 'minecraft:block/iron_block', particle: 'minecraft:block/exposed_cut_copper' })

	// Pieces of Atmos: a sighting post for fixing your position against the stars.
	countClicksAboard(event.create('skylore:sighting_post'), 'skylore:sighting_post')
		.displayName('Sighting Post')
		.soundType('copper')
		.hardness(2.0)
		.resistance(6.0)
		.requiresTool(true)
		.tagBlock('minecraft:mineable/pickaxe')
		.parentModel('minecraft:block/cube_bottom_top')
		.textures({ side: 'minecraft:block/cut_copper', top: 'minecraft:block/lapis_block', bottom: 'minecraft:block/iron_block', particle: 'minecraft:block/cut_copper' })

	// Star Chart (Act II): a chart table for a ship's deck. Locked by skydock_scout; the galaxy scan
	// (server_scripts/27_story_proofs.js) needs one aboard a launched Skydock ship at Y >= 256.
	countClicksAboard(event.create('skylore:star_chart'), 'skylore:star_chart')
		.displayName('Star Chart')
		.soundType('copper')
		.hardness(2.0)
		.resistance(6.0)
		.requiresTool(true)
		.tagBlock('minecraft:mineable/pickaxe')
		.parentModel('minecraft:block/cube_bottom_top')
		.textures({ side: 'minecraft:block/oxidized_cut_copper', top: 'minecraft:block/cartography_table_top', bottom: 'minecraft:block/iron_block', particle: 'minecraft:block/oxidized_cut_copper' })
})
