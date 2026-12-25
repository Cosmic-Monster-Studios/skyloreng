// Hold the Line: "Survive a Chaos Night".
// Grants the hidden tracking advancement skylore:logged/chaos_night_survived to a player who was in
// the Overworld, alive, for at least half of a Chaos Moon night (ChaosMoon2 lunar events
// enhancedcelestials:chaos_moon and super_chaos_moon, run by Enhanced Celestials 2), once the moon
// has set. Dying during the night resets the count. The grant goes through global.grantAdvancement;
// the tile checks the advancement, so a night survived before the chapter opened still counts.

var CHAOS_ADVANCEMENT = 'skylore:logged/chaos_night_survived'
var CHAOS_CHECK_TICKS = 100
// A Minecraft night is about 10 minutes = 120 checks at 5 s. Half the night counts.
var CHAOS_MIN_CHECKS = 60

var EnhancedCelestials = null
try {
	EnhancedCelestials = Java.loadClass('dev.corgitaco.enhancedcelestials2core.EnhancedCelestials')
} catch (e) {
	console.warn('[Skylore] chaos_night: Enhanced Celestials not available, Survive a Chaos Night will not fire: ' + e)
}

function chaosMoonActive(level) {
	if (EnhancedCelestials === null) return false
	var forecast = EnhancedCelestials.lunarForecastWorldData(level)
	if (!forecast.isPresent()) return false
	forecast = forecast.get()
	if (!forecast.isEventActive()) return false
	var key = forecast.currentLunarEventHolder().unwrapKey()
	if (!key.isPresent()) return false
	return String(key.get().location()).indexOf('chaos_moon') >= 0
}

// In Control stops hostile mobs at 55 a player (config/incontrol/spawn.json), which cancels the Chaos Moon's
// extra spawns. Its "chaos" phase lifts that to 140; the phase is on only while the moon is up.
var chaosServerTicks = 0
var chaosPhase = null
ServerEvents.tick(event => {
	chaosServerTicks++
	if (chaosServerTicks % CHAOS_CHECK_TICKS !== 0) return
	var on = false
	try {
		on = chaosMoonActive(event.server.overworld())
	} catch (e) {
		return
	}
	if (on === chaosPhase) return
	chaosPhase = on
	event.server.runCommandSilent(on ? 'incontrol setphase chaos' : 'incontrol clearphase chaos')
	console.info('[Skylore] chaos_night: phase ' + (on ? 'on' : 'off'))
})

PlayerEvents.tick(event => {
	var player = event.player
	if (!player || player.tickCount % CHAOS_CHECK_TICKS !== 0) return
	if (player.persistentData.getBoolean('skylore_chaos_night_granted')) return
	if (String(player.level.dimension) !== 'minecraft:overworld') return
	try {
		var count = player.persistentData.getInt('skylore_chaos_night_checks')
		if (chaosMoonActive(player.level)) {
			if (player.isAlive()) player.persistentData.putInt('skylore_chaos_night_checks', count + 1)
			return
		}
		if (count <= 0) return
		if (count >= CHAOS_MIN_CHECKS && typeof global.grantAdvancement === 'function') {
			if (!global.grantAdvancement(player, CHAOS_ADVANCEMENT)) return
			player.persistentData.putBoolean('skylore_chaos_night_granted', true)
			console.info('[Skylore] chaos_night: granted for ' + player.username + ' (' + count + ' checks)')
		}
		player.persistentData.putInt('skylore_chaos_night_checks', 0)
	} catch (e) {
		console.error('[Skylore] chaos_night: check failed: ' + e)
	}
})

EntityEvents.death('minecraft:player', event => {
	var player = event.entity
	if (player && player.persistentData) player.persistentData.putInt('skylore_chaos_night_checks', 0)
})

console.info('[Skylore] chaos_night: loaded (celestials=' + (EnhancedCelestials !== null) + ')')
