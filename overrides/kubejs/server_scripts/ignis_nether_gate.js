// Vanilla nether portals never open. Ignis is rocket-only.
// Startup NativeEvents also cancel portal spawn + non-rocket travel.

var IGNITE = {
	'minecraft:flint_and_steel': true,
	'minecraft:fire_charge': true,
}

function ridingRocket(entity) {
	var type = ''
	var vehicle = ''
	try {
		if (entity && entity.type) type = String(entity.type)
	} catch (e1) {}
	try {
		if (entity && entity.vehicle && entity.vehicle.type) vehicle = String(entity.vehicle.type)
	} catch (e2) {}
	return type.indexOf('ad_astra:') === 0 || vehicle.indexOf('ad_astra:') === 0
		|| type.indexOf('rocket') !== -1 || type.indexOf('lander') !== -1
		|| vehicle.indexOf('rocket') !== -1 || vehicle.indexOf('lander') !== -1
}

function tellPortalLocked(player) {
	if (!player || !player.tell) return
	player.tell(Text.red('Portals stay dark. Reach Ignis with a Tier 1 rocket.'))
}

function extinguishPortal(level, x, y, z) {
	var block
	try {
		block = level.getBlock(x, y, z)
	} catch (e) {
		return
	}
	if (!block) return
	var id = ''
	try {
		id = String(block.id)
	} catch (e2) {
		id = ''
	}
	if (id === 'minecraft:nether_portal') {
		block.set('minecraft:air')
	}
}

BlockEvents.rightClicked(event => {
	if (event.level.isClientSide()) return
	var item = ''
	try {
		item = String(event.item.id)
	} catch (e) {
		item = ''
	}
	if (!IGNITE[item]) return
	var block = ''
	try {
		block = String(event.block.id)
	} catch (e2) {
		block = ''
	}
	if (block !== 'minecraft:obsidian' && block !== 'minecraft:nether_portal') return
	// Tell and record first: event.cancel() ends the handler, so nothing after it runs.
	tellPortalLocked(event.player)
	if (event.player && typeof global.grantAdvancement === 'function') global.grantAdvancement(event.player, 'skylore:logged/portal_stays_dark')
	event.cancel()
})

BlockEvents.placed('minecraft:nether_portal', event => {
	if (event.level.isClientSide()) return
	event.cancel()
})

PlayerEvents.tick(event => {
	var player = event.player
	if (!player || player.level.isClientSide()) return
	if (player.tickCount % 10 !== 0) return
	if (ridingRocket(player)) return
	var x = Math.floor(player.x)
	var y = Math.floor(player.y)
	var z = Math.floor(player.z)
	var level = player.level
	var ox
	var oy
	var oz
	for (ox = -1; ox <= 1; ox++) {
		for (oy = -1; oy <= 2; oy++) {
			for (oz = -1; oz <= 1; oz++) {
				extinguishPortal(level, x + ox, y + oy, z + oz)
			}
		}
	}
})
