// Ignis is the Nether. Vanilla portals stay locked; only Ad Astra rockets/landers enter.
// Also blocks Tempad timedoors and /execute in minecraft:the_nether.

var IGNIS_PORTAL_GATE_ENABLED = true

function cancelIfVanillaNether(entity, dimension) {
	if (!IGNIS_PORTAL_GATE_ENABLED) return false
	if (String(dimension) !== 'minecraft:the_nether') return false
	var type = entity && entity.type ? String(entity.type) : ''
	var vehicle = ''
	try {
		if (entity && entity.vehicle && entity.vehicle.type) {
			vehicle = String(entity.vehicle.type)
		}
	} catch (err) {
		vehicle = ''
	}
	var adAstra = type.indexOf('ad_astra:') === 0 || vehicle.indexOf('ad_astra:') === 0
		|| type.indexOf('rocket') !== -1 || type.indexOf('lander') !== -1
		|| vehicle.indexOf('rocket') !== -1 || vehicle.indexOf('lander') !== -1
	return !adAstra
}

try {
	NativeEvents.onEvent('net.neoforged.neoforge.event.level.BlockEvent$PortalSpawnEvent', function (e) {
		if (!IGNIS_PORTAL_GATE_ENABLED) return
		e.setCanceled(true)
	})
	NativeEvents.onEvent('net.neoforged.neoforge.event.entity.EntityTravelToDimensionEvent', function (e) {
		if (cancelIfVanillaNether(e.entity, e.dimension)) {
			e.setCanceled(true)
		}
	})
} catch (err) {
	console.warn('[Skylore] ignis_portals: NativeEvents not bound (' + err + ')')
}

console.info('[Skylore] ignis_portals: NeoForge NativeEvents (gate=' + IGNIS_PORTAL_GATE_ENABLED + ')')
