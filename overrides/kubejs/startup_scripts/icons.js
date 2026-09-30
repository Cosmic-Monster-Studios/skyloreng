// kubejs/startup_scripts/icons.js
// Class icon items used by FTB Quests (e.g. skylore:explorer).

StartupEvents.registry('item', event => {
	const ids = [
		'botanist',
		'engineer',
		'explorer',
		'combat_specialist',
		'medic',
		'endurance'
	]

	ids.forEach(id => {
		event.create(`skylore:${id}`)
			.displayName(id.charAt(0).toUpperCase() + id.slice(1).replace('_', ' '))
			.texture(`skylore:item/${id}`)
	})

	// Noven's trophy brick — named_contacts will swap off netherite_block placeholder.
	event.create('skylore:block_of_massive_mass')
		.displayName('Block of Massive Mass')
		.texture('minecraft:block/netherite_block')
		.maxStackSize(1)
})
