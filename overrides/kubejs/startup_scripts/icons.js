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

	// Trans-Relocators: one per boss, handed over by a contact once their trial is done.
	// Behaviour is in server_scripts/25_trans_relocator.js.
	// Written out one by one: a forEach over an object here registered nothing and logged no error.
	event.create('skylore:trans_relocator_amanita').displayName('Trans-Relocator: the Hollow').texture('minecraft:item/recovery_compass_00').maxStackSize(1)
	event.create('skylore:trans_relocator_overhead').displayName('Trans-Relocator: the Yard').texture('minecraft:item/recovery_compass_00').maxStackSize(1)
	event.create('skylore:trans_relocator_static_deacon').displayName('Trans-Relocator: the Undercroft').texture('minecraft:item/recovery_compass_00').maxStackSize(1)
	event.create('skylore:trans_relocator_null_router').displayName('Trans-Relocator: the Vault').texture('minecraft:item/recovery_compass_00').maxStackSize(1)
	event.create('skylore:trans_relocator_matris_calyx').displayName('Trans-Relocator: the Proto-World').texture('minecraft:item/recovery_compass_00').maxStackSize(1)

	// Contact Tracer: points at the home of a story contact the player has heard a rumour about.
	// Behaviour is in server_scripts/24_contact_tracer.js.
	event.create('skylore:contact_tracer')
		.displayName('Contact Tracer')
		.texture('minecraft:item/recovery_compass_16')
		.maxStackSize(1)
})
