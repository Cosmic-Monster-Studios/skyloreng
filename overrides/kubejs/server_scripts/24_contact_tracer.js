// Contact Tracer: the item that finds a story contact's home.
//
// Using it looks for the nearest home of every contact the player holds a rumour about
// (advancement skylore:npc/rumor_<id>) and hands back a compass locked onto each one found.
// Homes are structure tags the pack owns, skylore:contact/<id>, so the structures mod can add or
// rename homes without this script changing.
//
// Rumours: the First Contact Protocol quest gives Anthon's. Talking to a contact gives the next
// one (CONTACT_REFERRALS). Holding met_amanita gives Amanita's. Anything else that should reveal
// a contact (a lectern, a trade, loot) only has to grant the rumour advancement.

var TRACER_CONTACTS = [
	{ id: 'anthon', name: 'Anthon' },
	{ id: 'noven', name: 'Noven the Third' },
	{ id: 'john', name: 'John the Woken' },
	{ id: 'viridis', name: 'Viridis' },
	{ id: 'amanita', name: 'Amanita' }
]
var CONTACT_REFERRALS = { anthon: 'noven', noven: 'john', john: 'viridis' }
var TRACER_SEARCH_CHUNKS = 100
var TRACER_COOLDOWN_TICKS = 200

var TracerRegistries = Java.loadClass('net.minecraft.core.registries.Registries')
var TracerTagKey = Java.loadClass('net.minecraft.tags.TagKey')
var TracerResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation')

function tracerHasAdvancement(player, id) {
	try {
		var holder = player.server.getAdvancements().get(TracerResourceLocation.parse(id))
		if (!holder) return false
		return player.getAdvancements().getOrStartProgress(holder).isDone()
	} catch (e) {
		return false
	}
}

function tracerFindHome(level, origin, contactId) {
	try {
		var tag = TracerTagKey.create(TracerRegistries.STRUCTURE, TracerResourceLocation.parse('skylore:contact/' + contactId))
		return level.findNearestMapStructure(tag, origin, TRACER_SEARCH_CHUNKS, false)
	} catch (e) {
		console.warn('[Skylore] contact_tracer: search failed for ' + contactId + ': ' + e)
		return null
	}
}

function tracerGiveCompass(player, contact, pos) {
	var who = player.username
	var data = '{skylore_contact:"' + contact.id + '"}'
	player.server.runCommandSilent('clear ' + who + ' minecraft:compass[minecraft:custom_data~' + data + ']')
	player.server.runCommandSilent('give ' + who + ' minecraft:compass[minecraft:lodestone_tracker={target:{pos:[I;' +
		pos.getX() + ',' + pos.getY() + ',' + pos.getZ() + '],dimension:"minecraft:overworld"},tracked:false},' +
		'minecraft:custom_name=\'{"text":"Bearing: ' + contact.name + '","italic":false,"color":"aqua"}\',' +
		'minecraft:custom_data=' + data + ']')
}

ItemEvents.rightClicked('skylore:contact_tracer', event => {
	const player = event.player
	const level = event.level
	if (!player || level.isClientSide()) return
	if (player.cooldowns.isOnCooldown(event.item.item)) return
	player.cooldowns.addCooldown(event.item.item, TRACER_COOLDOWN_TICKS)
	// level.dimension prints as a ResourceKey here ("ResourceKey[minecraft:dimension / minecraft:overworld]"),
	// so look for the id inside it.
	if (String(level.dimension).indexOf('minecraft:overworld') < 0) {
		player.tell(Text.of('Contact Tracer: no signal off Atmos.').gray())
		return
	}
	var known = 0
	var origin = player.blockPosition()
	for (var i = 0; i < TRACER_CONTACTS.length; i++) {
		var contact = TRACER_CONTACTS[i]
		if (!tracerHasAdvancement(player, 'skylore:npc/rumor_' + contact.id)) continue
		known++
		var pos = tracerFindHome(level, origin, contact.id)
		if (!pos) {
			player.tell(Text.of(contact.name + ': nothing in range. Try from another island.').gray())
			continue
		}
		var dx = pos.getX() - origin.getX()
		var dz = pos.getZ() - origin.getZ()
		var blocks = Math.round(Math.sqrt(dx * dx + dz * dz))
		tracerGiveCompass(player, contact, pos)
		player.tell(Text.of(contact.name + ': ' + blocks + ' blocks. Compass set.').aqua())
	}
	if (known == 0) {
		player.tell(Text.of('Contact Tracer: no rumours on file. Talk to people.').gray())
	}
})

// Rumour sources that are not quest rewards.
ItemEvents.entityInteracted(event => {
	const player = event.player
	if (!player || event.hand != 'MAIN_HAND' || typeof global.grantAdvancement !== 'function') return
	var target = event.target
	if (!target || !target.tags || !target.tags.contains('skylore_contact')) return
	for (var from in CONTACT_REFERRALS) {
		if (target.tags.contains('contact_' + from)) {
			global.grantAdvancement(player, 'skylore:npc/rumor_' + CONTACT_REFERRALS[from])
		}
	}
})

PlayerEvents.tick(event => {
	const player = event.player
	if (!player || player.tickCount % 200 !== 0 || !player.stages) return
	if (typeof global.grantAdvancement !== 'function') return
	if (player.stages.has('met_amanita')) global.grantAdvancement(player, 'skylore:npc/rumor_amanita')
})

console.info('[Skylore] contact_tracer: loaded.')
