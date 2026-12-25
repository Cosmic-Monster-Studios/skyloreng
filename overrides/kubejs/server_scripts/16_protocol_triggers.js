// Fleet Survival Protocol story triggers and the Block of Massive Mass.
//
// - 'first_respawn': the first time a player respawns after dying, un-hides Crash Landing's
//   "The Same Bed" tile (the Immortality Anomaly beat).
// - 'void_rescue': the first time Skylore Islands' void-fall protection catches a player
//   (they drop below the rescue line and come back up alive), un-hides "Pulled Back".
// - Noven's Block of Massive Mass: while it is anywhere in a player's inventory, a 30-second
//   slowness pulse every 5 minutes. The lore says the show is carrying it.
//
// The two story beats grant hidden advancements (skylore:logged/first_respawn, void_rescue) through
// global.grantAdvancement; the tiles are revealed by and check those advancements. Once per player.

// Below every island (Atmos islands sit at Y 60-260). Skylore Islands rescues at voidFallRescueY
// (-64); a player at terminal speed crosses a few blocks per tick, so the line sits well above the
// rescue point or a 10-tick sample misses the fall. Back above RESCUED_Y alive = rescued.
var VOID_LINE_Y = 20
var RESCUED_Y = 40
var MASSIVE_MASS = 'skylore:block_of_massive_mass'
var MASS_PULSE_TICKS = 6000
var MASS_SLOW_SECONDS = 30

function runAsPlayer(player, command) {
	try {
		// var, not const: nested-block consts are unreliable in this KubeJS/Rhino build.
		var stack = player.createCommandSourceStack()
		player.server.getCommands().performPrefixedCommand(stack, command)
		return true
	} catch (e) {
		console.error('[Skylore] protocol: command failed (' + command + '): ' + e)
		return false
	}
}

// Grants the hidden tracking advancement the tile checks. The flag is set only once the grant
// landed, so a failed grant retries next time. New flag keys: old saves may hold the burned ones.
function fireOnce(player, flag, advancementId) {
	if (player.persistentData.getBoolean(flag)) return
	if (typeof global.grantAdvancement !== 'function') return
	if (global.grantAdvancement(player, advancementId)) {
		player.persistentData.putBoolean(flag, true)
		console.info('[Skylore] protocol: ' + advancementId + ' granted to ' + player.username)
	}
}

function carriesMassiveMass(player) {
	try {
		var inv = player.inventory
		var n = inv.getContainerSize()
		for (var i = 0; i < n; i++) {
			var stack = inv.getItem(i)
			if (!stack.isEmpty() && String(stack.id) === MASSIVE_MASS) return true
		}
	} catch (e) {
		console.error('[Skylore] protocol: inventory probe failed: ' + e)
	}
	return false
}

PlayerEvents.respawned(event => {
	const player = event.player
	if (!player) return
	// A death in the void is not a rescue.
	player.persistentData.putBoolean('skylore_void_falling', false)
	// Leaving the End through the exit portal is a respawn too; only a real death counts.
	if (event.endConquered) return
	fireOnce(player, 'skylore_first_respawn_granted', 'skylore:logged/first_respawn')
})

PlayerEvents.tick(event => {
	const player = event.player
	if (!player || player.tickCount % 10 !== 0) return

	if (!player.persistentData.getBoolean('skylore_void_rescue_granted')) {
		if (String(player.level.dimension) === 'minecraft:overworld') {
			if (player.y < VOID_LINE_Y) {
				player.persistentData.putBoolean('skylore_void_falling', true)
			} else if (player.persistentData.getBoolean('skylore_void_falling') && player.y > RESCUED_Y && player.alive) {
				player.persistentData.putBoolean('skylore_void_falling', false)
				fireOnce(player, 'skylore_void_rescue_granted', 'skylore:logged/void_rescue')
			}
		}
	}

	if (player.tickCount % MASS_PULSE_TICKS === 0 && carriesMassiveMass(player)) {
		runAsPlayer(player, 'effect give @s minecraft:slowness ' + MASS_SLOW_SECONDS + ' 1')
		player.tell(Text.gray('The Block of Massive Mass makes its presence known.'))
	}
})

console.info('[Skylore] protocol_triggers: loaded.')
