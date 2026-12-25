// Contact Tracer: the item that finds a story contact's home.
//
// Using it gives a compass to the home of every contact the player holds a rumor about
// (advancement skylore:npc/rumor_<id>). A search for a home stops the whole game until it is done, for everybody on a
// server. So a home that was found is remembered, only missing ones are searched, and never two in one go.
// Homes are structure tags the pack owns, skylore:contact/<id>, so the structures mod can add or
// rename homes without this script changing.
//
// Rumors: the First Contact Protocol quest gives Anthon's. Talking to a contact gives the next
// one (CONTACT_REFERRALS). Holding met_amanita gives Amanita's. Anything else that should reveal
// a contact (a lectern, a trade, loot) only has to grant the rumor advancement.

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
// This much farther from a home than when it was found, a nearer one is likely: search again.
var TRACER_MOVED_BLOCKS = 1500
// This close to a home whose contact they still haven't met, look again: an update can move homes in land nobody has seen.
var TRACER_NEAR_BLOCKS = 200
var TRACER_TICKS_BETWEEN_SEARCHES = 20
var TRACER_HOMES_KEPT = 8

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

function tracerBlocks(origin, home) {
	var dx = home.x - origin.getX()
	var dz = home.z - origin.getZ()
	return Math.round(Math.sqrt(dx * dx + dz * dz))
}

// The homes found so far, per contact: [x, y, z, how far away it was from where the search was made].
function tracerMemory(player) {
	var text = String(player.persistentData.getString('skylore_tracer'))
	return text ? JSON.parse(text) : {}
}

// The nearest home that is still a good answer from here, or null if it takes a search.
function tracerRemembered(player, origin, id) {
	var found = tracerMemory(player)[id] || []
	var best = null
	for (var i = 0; i < found.length; i++) {
		var home = { x: found[i][0], y: found[i][1], z: found[i][2] }
		var blocks = tracerBlocks(origin, home)
		if (blocks > found[i][3] + TRACER_MOVED_BLOCKS) continue
		if (blocks < TRACER_NEAR_BLOCKS && !tracerHasAdvancement(player, 'skylore:npc/met_' + id)) return null
		if (!best || blocks < tracerBlocks(origin, best)) best = home
	}
	return best
}

function tracerRemember(player, origin, id, home) {
	var memory = tracerMemory(player)
	var away = tracerBlocks(origin, home)
	var kept = []
	var found = memory[id] || []
	for (var i = 0; i < found.length; i++) {
		// The same home again, found from up close: keep the longer way, or the trip back would start another search.
		if (found[i][0] === home.x && found[i][2] === home.z) away = Math.max(away, found[i][3])
		// A home that should be right here and wasn't found is gone.
		else if (tracerBlocks(origin, { x: found[i][0], z: found[i][2] }) >= TRACER_NEAR_BLOCKS) kept.push(found[i])
	}
	kept.push([home.x, home.y, home.z, away])
	memory[id] = kept.slice(-TRACER_HOMES_KEPT)
	player.persistentData.putString('skylore_tracer', JSON.stringify(memory))
}

function tracerPoint(player, origin, contact, home) {
	tracerGiveCompass(player, contact, home)
	player.tell(Text.of(contact.name + ': ' + tracerBlocks(origin, home) + ' blocks. Compass set.').aqua())
}

// One search, then a second for the game to catch its breath, then the next.
function tracerSearch(server, name, origin, missing) {
	server.scheduleInTicks(TRACER_TICKS_BETWEEN_SEARCHES, function () {
		var player = null
		for (var i = 0; i < server.players.size(); i++) if (String(server.players.get(i).username) === name) player = server.players.get(i)
		if (!player || String(player.level.dimension).indexOf('minecraft:overworld') < 0) return
		var contact = missing.shift()
		var pos = tracerFindHome(player.level, origin, contact.id)
		if (pos) {
			var home = { x: pos.getX(), y: pos.getY(), z: pos.getZ() }
			tracerRemember(player, origin, contact.id, home)
			tracerPoint(player, origin, contact, home)
		} else {
			player.tell(Text.of(contact.name + ': nothing in range. Try from another island.').gray())
		}
		if (missing.length > 0) tracerSearch(server, name, origin, missing)
	})
}

function tracerGiveCompass(player, contact, pos) {
	var who = player.username
	var data = '{skylore_contact:"' + contact.id + '"}'
	player.server.runCommandSilent('clear ' + who + ' minecraft:compass[minecraft:custom_data~' + data + ']')
	player.server.runCommandSilent('give ' + who + ' minecraft:compass[minecraft:lodestone_tracker={target:{pos:[I;' +
		pos.x + ',' + pos.y + ',' + pos.z + '],dimension:"minecraft:overworld"},tracked:false},' +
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
	var missing = []
	var origin = player.blockPosition()
	for (var i = 0; i < TRACER_CONTACTS.length; i++) {
		var contact = TRACER_CONTACTS[i]
		if (!tracerHasAdvancement(player, 'skylore:npc/rumor_' + contact.id)) continue
		known++
		var home = tracerRemembered(player, origin, contact.id)
		if (home) tracerPoint(player, origin, contact, home)
		else missing.push(contact)
	}
	if (missing.length > 0) {
		player.setStatusMessage(Text.of('Contact Tracer: searching. Hold on.').aqua())
		tracerSearch(player.server, String(player.username), origin, missing)
	}
	if (known == 0) {
		player.tell(Text.of('Contact Tracer: no rumors on file. Talk to people.').gray())
	}
})

// Rumor sources that are not quest rewards.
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
