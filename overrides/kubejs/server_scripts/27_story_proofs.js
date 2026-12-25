// Act I story proofs. Each grants a hidden tracking advancement; the quest
// tiles check the advancement, so a proof earned before the tile opened still counts. These are
// proofs, not gates: StageLock and QuestQueen do all the gating.
//
// - skylore:logged/landfall          standing on island ground in a different island cell from the
//                                    player's crash island (Leaving the Island).
// - skylore:logged/way_back          back on the crash island after Landfall (side tile).
// - skylore:logged/skydock_launched  aboard a player-built Skydock ship, 64 blocks clear of its dock (Windward).
// - skylore:logged/galaxy_scan       aboard a launched player-built Skydock ship carrying a
//                                    skylore:star_chart block, in the Overworld at Y >= 256 (Star Chart).
// - skylore:logged/caught_by_the_sky  fallen 300 blocks and into the void (An Encore, Smoke and Steel).
//
// Uses Skylore Islands' public IslandsApi and Skydock's ShipManager.attachedShip. Both are looked
// up once; if a mod is missing the matching proof simply never fires and the log says so once.

var PROOF_INTERVAL_TICKS = 40
var SHIP_CLEAR_BLOCKS = 64

var IslandsApi = null
var ShipManager = null
try {
	IslandsApi = Java.loadClass('com.skylore.islands.api.IslandsApi')
} catch (e) {
	console.warn('[Skylore] story_proofs: IslandsApi not available, Landfall will not fire: ' + e)
}
var HAS_ISLAND_AT = false
try {
	HAS_ISLAND_AT = typeof IslandsApi.islandAt === 'function'
} catch (e) {
	console.warn('[Skylore] story_proofs: this Skylore Islands has no islandAt, so the far ends of big islands do not count')
}
try {
	ShipManager = Java.loadClass('dev.skydock.ship.ShipManager')
} catch (e) {
	console.warn('[Skylore] story_proofs: Skydock ShipManager not available, first flight will not fire: ' + e)
}

function proofGrant(player, id) {
	if (typeof global.grantAdvancement === 'function') return global.grantAdvancement(player, id)
	return false
}

function inOverworld(player) {
	try {
		return String(player.level.dimension) === 'minecraft:overworld'
	} catch (e) {
		return false
	}
}

function sameCell(a, b) {
	return a !== null && b !== null && Number(a.x()) === Number(b.x()) && Number(a.z()) === Number(b.z())
}

// The island the ground under the player belongs to. A big one reaches far into the grid cells around its own, so the
// cell alone isn't enough.
function islandUnder(player, x, z) {
	if (!HAS_ISLAND_AT) return IslandsApi.cellAt(player.level, player.blockPosition())
	var island = IslandsApi.islandAt(player.level, x, z)
	return island.isPresent() ? island.get() : null
}

// Older worlds may hold these two proofs from the spawn island. They go, as long as Landfall is not claimed.
function takeBackEarlyProofs(player) {
	var early = ['landfall', 'way_back']
	for (var i = 0; i < early.length; i++) {
		player.server.runCommandSilent('advancement revoke ' + player.username + ' only skylore:logged/' + early[i])
		// grantAdvancement keeps a flag of its own, and grants nothing twice.
		player.persistentData.remove('skylore_adv2_skylore_logged_' + early[i])
		player.persistentData.putBoolean('skylore_proof_' + early[i], false)
	}
}

function checkIslandProofs(player) {
	if (IslandsApi === null || !inOverworld(player)) return
	if (!player.onGround()) return
	var home = IslandsApi.homeCellOf(player)
	if (!home.isPresent()) return
	home = home.get()
	var level = player.level
	var bx = Math.floor(player.x)
	var bz = Math.floor(player.z)
	// Real island terrain under the player, not a platform built out over the void.
	if (!IslandsApi.isIslandColumn(level, bx, bz)) return
	var here = islandUnder(player, bx, bz)
	if (here === null) return
	var landed = player.persistentData.getBoolean('skylore_proof_landfall')
	// Everyone starts on the world's spawn island for a few seconds, before the crash landing. That isn't an island you
	// reached, so nothing counts until you have stood on your own.
	var beenHome = player.persistentData.getBoolean('skylore_proof_been_home')
	if (!sameCell(here, home)) {
		if (beenHome && !landed && IslandsApi.islandExists(level, here)) {
			// Flag only a grant that landed, so a missing advancement retries on the next pass.
			if (proofGrant(player, 'skylore:logged/landfall')) {
				player.persistentData.putBoolean('skylore_proof_landfall', true)
				console.info('[Skylore] story_proofs: landfall for ' + player.username + ' at cell ' + here)
			}
		}
	} else if (!beenHome) {
		player.persistentData.putBoolean('skylore_proof_been_home', true)
		if (landed && !player.stages.has('aircraft_parts')) takeBackEarlyProofs(player)
	} else if (landed && !player.persistentData.getBoolean('skylore_proof_way_back')) {
		if (proofGrant(player, 'skylore:logged/way_back')) {
			player.persistentData.putBoolean('skylore_proof_way_back', true)
		}
	}
}

function checkShipProof(player) {
	if (ShipManager === null || player.persistentData.getBoolean('skylore_proof_skydock_launched')) return
	var ship = ShipManager.attachedShip(player)
	if (ship === null || ship.wrecked || String(ship.kind) !== 'PLAYER') return
	// A launched ship starts moored over its dock. The proof is flying it clear, which needs an engine and a helm.
	if (ship.moored) return
	var fromDockX = ship.pose.x() - ship.dock.getX()
	var fromDockZ = ship.pose.z() - ship.dock.getZ()
	if (fromDockX * fromDockX + fromDockZ * fromDockZ < SHIP_CLEAR_BLOCKS * SHIP_CLEAR_BLOCKS) return
	if (proofGrant(player, 'skylore:logged/skydock_launched')) {
		player.persistentData.putBoolean('skylore_proof_skydock_launched', true)
		console.info('[Skylore] story_proofs: skydock_launched for ' + player.username)
	}
}

var GALAXY_SCAN_Y = 256
var BlockRegistry = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries').BLOCK

function shipCarries(ship, blockId) {
	var it = ship.blocks.values().iterator()
	while (it.hasNext()) {
		var state = it.next()
		if (String(BlockRegistry.getKey(state.getBlock())) === blockId) return true
	}
	return false
}

function checkGalaxyScan(player) {
	if (ShipManager === null || player.persistentData.getBoolean('skylore_proof_galaxy_scan')) return
	if (!inOverworld(player) || player.y < GALAXY_SCAN_Y) return
	var ship = ShipManager.attachedShip(player)
	if (ship === null || ship.wrecked || String(ship.kind) !== 'PLAYER') return
	if (!shipCarries(ship, 'skylore:star_chart')) return
	if (proofGrant(player, 'skylore:logged/galaxy_scan')) {
		player.persistentData.putBoolean('skylore_proof_galaxy_scan', true)
		console.info('[Skylore] story_proofs: galaxy_scan for ' + player.username + ' at y ' + Math.floor(player.y))
	}
}

var SKY_FALL_BLOCKS = 300
var SKY_FALL_Y = -20

// Every tick, not every two seconds: the sky catches a falling player a moment below this height, and the fall
// distance starts again from there.
function checkSkyFall(player) {
	if (player.y >= SKY_FALL_Y || player.fallDistance < SKY_FALL_BLOCKS) return
	if (player.persistentData.getBoolean('skylore_proof_caught_by_the_sky') || !inOverworld(player)) return
	if (proofGrant(player, 'skylore:logged/caught_by_the_sky')) {
		player.persistentData.putBoolean('skylore_proof_caught_by_the_sky', true)
		console.info('[Skylore] story_proofs: caught_by_the_sky for ' + player.username)
	}
}

PlayerEvents.tick(event => {
	var player = event.player
	if (!player) return
	try {
		checkSkyFall(player)
	} catch (e) {
		console.error('[Skylore] story_proofs: sky fall check failed: ' + e)
	}
	if (player.tickCount % PROOF_INTERVAL_TICKS !== 0) return
	try {
		checkIslandProofs(player)
	} catch (e) {
		console.error('[Skylore] story_proofs: island check failed: ' + e)
	}
	try {
		checkShipProof(player)
	} catch (e) {
		console.error('[Skylore] story_proofs: ship check failed: ' + e)
	}
	try {
		checkGalaxyScan(player)
	} catch (e) {
		console.error('[Skylore] story_proofs: galaxy scan check failed: ' + e)
	}
})

console.info('[Skylore] story_proofs loaded (islands=' + (IslandsApi !== null) + ', skydock=' + (ShipManager !== null) + ')')
