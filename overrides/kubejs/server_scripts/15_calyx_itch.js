// Calyx easter egg: the first time a Calyx infection takes hold of a player, grant the hidden
// tracking advancement skylore:logged/calyx_itch. Field Medicine's "The Itch" (patient_zero) is
// hidden_until that advancement and checks it as its task, so QuestQueen reveals and credits the
// tile through its own advancement path (including an itch caught before the chapter opened).
//
// Fixes:
// - Reads the mod's infection level instead of mob effects. The old prefix match on effects also
//   fired on the gene-splice effects, and never saw a real infection (see the probe below).
// - No more `questqueen trigger` from the player's own command source (that command needs
//   permission 2 and silently failed for normal players). The grant goes through
//   global.grantAdvancement (startup_scripts/skylore_globals.js), which runs the advancement
//   command from the server source and reports whether the grant actually landed.
// - The once-flag is set only after a grant that landed, so a failed grant retries next pass.
//   New flag key: old saves may hold 'calyx_itch_fired' burned by the old, failing trigger.

const CALYX_ITCH_ADVANCEMENT = 'skylore:logged/calyx_itch'
const CALYX_ITCH_FLAG = 'skylore_calyx_itch_granted'

// Immortuos Calyx keeps infection as a player data attachment (infectionPercent), not as a mob
// effect: its contagion/consumption effects are stripped from uninfected players at once, and an
// infected player need not carry any of them. So the probe reads the attachment (checked in game
// 2026-11-25: /immortuoscalyx setInfectionPercent <player> 20 reads back 20 here). Gene splices
// are a separate field and do not raise infectionPercent.
var CalyxData = null
try {
	CalyxData = Java.loadClass('com.cartoonishvillain.immortuoscalyx.data.player.PlayerInfectionDataAttachment')
} catch (e) {
	console.warn('[Skylore] calyx_itch: Immortuos Calyx data class not available, The Itch will not fire: ' + e)
}

function hasCalyxInfection(player) {
	if (CalyxData === null) return false
	try {
		return player.getData(CalyxData.INFECTION_DATA.get()).getInfectionPercent() > 0
	} catch (e) {
		console.error('[Skylore] calyx_itch probe failed: ' + e)
		return false
	}
}

PlayerEvents.tick(event => {
	const player = event.player
	if (!player || player.tickCount % 100 !== 0) return
	if (player.persistentData.getBoolean(CALYX_ITCH_FLAG)) return
	if (!hasCalyxInfection(player)) return
	if (typeof global.grantAdvancement !== 'function') return
	if (global.grantAdvancement(player, CALYX_ITCH_ADVANCEMENT)) {
		player.persistentData.putBoolean(CALYX_ITCH_FLAG, true)
		console.info('[Skylore] calyx_itch: granted for ' + player.username)
	}
})

console.info('[Skylore] calyx_itch: loaded.')
