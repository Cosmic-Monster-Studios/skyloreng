// Fleet Survival Protocol story triggers and the Block of Massive Mass.
//
// - 'first_respawn': the first time a player respawns after dying, un-hides Crash Landing's
//   "The Same Bed" tile (the Immortality Anomaly beat).
// - 'void_rescue': the first time Skylore Islands' void-fall protection catches a player
//   (they drop below the rescue line and come back up alive), un-hides "Pulled Back".
// - Noven's Block of Massive Mass: while it is anywhere in a player's inventory, a 30-second
//   slowness pulse every 5 minutes. The lore says the show is carrying it.
//
// Triggers go through the QuestQueen command with the PLAYER's command source, same route as
// 15_calyx_itch.js, and each fires once per player (persistentData guard).

// Matches voidFallRescueY in config/skylore_islands-server.toml, with a little margin.
var VOID_LINE_Y = -35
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

function fireOnce(player, flag, triggerId) {
	if (player.persistentData.getBoolean(flag)) return
	player.persistentData.putBoolean(flag, true)
	if (runAsPlayer(player, 'questqueen trigger ' + triggerId)) {
		console.info('[Skylore] protocol: ' + triggerId + ' fired for ' + player.username)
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
	fireOnce(player, 'skylore_first_respawn_fired', 'first_respawn')
})

PlayerEvents.tick(event => {
	const player = event.player
	if (!player || player.tickCount % 10 !== 0) return

	if (!player.persistentData.getBoolean('skylore_void_rescue_fired')) {
		if (String(player.level.dimension) === 'minecraft:overworld') {
			if (player.y < VOID_LINE_Y) {
				player.persistentData.putBoolean('skylore_void_falling', true)
			} else if (player.persistentData.getBoolean('skylore_void_falling') && player.y > 0 && player.alive) {
				player.persistentData.putBoolean('skylore_void_falling', false)
				fireOnce(player, 'skylore_void_rescue_fired', 'void_rescue')
			}
		}
	}

	if (player.tickCount % MASS_PULSE_TICKS === 0 && carriesMassiveMass(player)) {
		runAsPlayer(player, 'effect give @s minecraft:slowness ' + MASS_SLOW_SECONDS + ' 1')
		player.tell(Text.gray('The Block of Massive Mass makes its presence known.'))
	}
})

console.info('[Skylore] protocol_triggers: loaded.')
