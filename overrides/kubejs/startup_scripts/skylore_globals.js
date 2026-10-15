// The one file that owns `global`. KubeJS 7 only allows writing `global` from a startup script;
// assigning it from a server script throws
//   "'global' cannot be assigned to in client or server scripts"
// which is a trap this pack already fell into once (the now-deleted server_scripts/00a_init.js).

/**
 * Grant a story advancement, once per player.
 *
 * Rewritten after a real boot log showed this spamming, every five seconds, forever:
 *   grantAdvancement failed for skylore:origins/fortis: TypeError: redeclaration of var playerName
 *
 * There were two separate bugs stacked on each other:
 *
 *  1. `const playerName = player.username` sat inside a try nested in a catch, and nested-block
 *     consts are unreliable in this Rhino build (see tools/lint-kubejs-rhino.mjs for the measured
 *     repro table). It is now a function-body-level declaration, which probed clean.
 *  2. The `player.advancements.getOrStartProgress(...)` fast path was handed a string id where it
 *     wants an AdvancementHolder, so it threw on *every* call - and the throw was swallowed by
 *     `catch (e1)`, which is why the failure looked like it came from the fallback. The vanilla
 *     `advancement grant` command is now the single path, because it is the one that works.
 *
 * The per-player flag matters: the callers (origin_stages.js, 10_story_advancements.js) run off a
 * 100-tick player loop, so without it the pack dispatched the same command ~16 times per player
 * every five seconds.
 *
 * The flag is only set once the player really has the advancement. `advancement grant` on an id
 * the server never loaded fails without throwing, and the old flag (skylore_adv_*) was set anyway.
 * That is what happened to every pack advancement while they sat in the 1.20-style `advancements/`
 * folder, which 1.21 ignores: worlds from that time hold flags for grants that never happened, so
 * e.g. "Field Training" stayed open at level 30. The flag prefix changed (skylore_adv2_) so those
 * stale flags are ignored, and an unloaded id is now reported and retried, never flagged.
 */
var ResourceLocationClass = Java.loadClass('net.minecraft.resources.ResourceLocation')

function skyloreAdvancementHolder(player, advancementId) {
	try {
		return player.server.getAdvancements().get(ResourceLocationClass.parse(String(advancementId)))
	} catch (e) {
		return undefined
	}
}

function skyloreHasAdvancement(player, holder) {
	try {
		return player.getAdvancements().getOrStartProgress(holder).isDone()
	} catch (e) {
		return undefined
	}
}

global.grantAdvancement = function grantAdvancement(player, advancementId) {
	if (!player || !advancementId) return false
	try {
		if (player.level && player.level.isClientSide()) return false
	} catch (e) {}

	var flag = 'skylore_adv2_' + String(advancementId).replace(/[^a-zA-Z0-9_]/g, '_')
	try {
		if (player.persistentData[flag]) return false
	} catch (e) {
		// No persistentData on this player type; fall through, the command is idempotent.
	}

	var holder = skyloreAdvancementHolder(player, advancementId)
	if (holder === null) {
		// The server has no such advancement (wrong folder, typo, datapack not loaded). Do not flag;
		// say so once per player so the log points at it, and try again on the next pass.
		try {
			var warned = 'skylore_adv2_missing_' + String(advancementId).replace(/[^a-zA-Z0-9_]/g, '_')
			if (!player.persistentData[warned]) {
				console.warn('[Skylore] grantAdvancement: advancement not loaded: ' + advancementId)
				player.persistentData[warned] = true
			}
		} catch (e1) {}
		return false
	}

	var playerName = player.username
	if (!playerName) return false
	if (skyloreHasAdvancement(player, holder) !== true) {
		try {
			player.server.runCommandSilent('advancement grant ' + playerName + ' only ' + advancementId)
		} catch (e2) {
			console.warn('[Skylore] grantAdvancement failed for ' + advancementId + ': ' + e2)
			return false
		}
	}

	// If the lookup itself is unavailable (holder undefined), keep the old behavior and trust the
	// command; otherwise flag only a grant that actually landed.
	if (holder !== undefined && skyloreHasAdvancement(player, holder) === false) return false
	try {
		player.persistentData[flag] = true
	} catch (e3) {}

	return true
}

console.info('[Skylore] startup globals: grantAdvancement')
