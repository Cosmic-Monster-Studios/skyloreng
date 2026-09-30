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
 */
global.grantAdvancement = function grantAdvancement(player, advancementId) {
	if (!player || !advancementId) return false
	try {
		if (player.level && player.level.isClientSide()) return false
	} catch (e) {}

	const flag = 'skylore_adv_' + String(advancementId).replace(/[^a-zA-Z0-9_]/g, '_')
	try {
		if (player.persistentData[flag]) return false
	} catch (e) {
		// No persistentData on this player type; fall through, the command is idempotent.
	}

	const playerName = player.username
	if (!playerName) return false
	try {
		player.server.runCommandSilent('advancement grant ' + playerName + ' only ' + advancementId)
	} catch (e2) {
		console.warn('[Skylore] grantAdvancement failed for ' + advancementId + ': ' + e2)
		return false
	}

	try {
		player.persistentData[flag] = true
	} catch (e3) {}

	return true
}

console.info('[Skylore] startup globals: grantAdvancement')
