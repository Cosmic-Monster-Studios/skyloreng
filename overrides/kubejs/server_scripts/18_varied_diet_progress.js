// Spice of Life: Carrot Edition -> quest book.
//
// SoL ships no advancement for eating new foods, so this reads the player's eaten-food count
// (SOLCarrotAPI food capability) and grants the silent advancement Crash Landing's "Varied Diet"
// note asks for. An advancement, not a QuestQueen trigger, so foods eaten before the note opens
// still count. Same pattern as 17_skill_tree_progress.js (Quest Queen Skills).

var DIET_MILESTONES = [{ count: 5, advancement: 'skylore:logged/varied_diet' }]
var solCarrotApi = null
try {
	solCarrotApi = Java.loadClass('com.cazsius.solcarrot.api.SOLCarrotAPI')
} catch (e) {
	console.warn('[Skylore] varied_diet_progress: Spice of Life not found, disabled: ' + e)
}

function eatenFoodCount(player) {
	try {
		return solCarrotApi.getFoodCapability(player).getEatenFoodCount()
	} catch (e) {
		return 0
	}
}

PlayerEvents.tick(event => {
	const player = event.player
	if (!solCarrotApi || !player || player.tickCount % 100 !== 50) return
	if (typeof global.grantAdvancement !== 'function') return
	var eaten = eatenFoodCount(player)
	for (var i = 0; i < DIET_MILESTONES.length; i++) {
		var milestone = DIET_MILESTONES[i]
		if (eaten >= milestone.count) global.grantAdvancement(player, milestone.advancement)
	}
})

console.info('[Skylore] varied_diet_progress: loaded.')
