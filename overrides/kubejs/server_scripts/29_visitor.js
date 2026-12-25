// kubejs/server_scripts/29_visitor.js
// The dragon and the first Heartseed, on claiming Assembled, Not Grown.
// The quest rewards a stage, because QuestQueen gives a stage to every member of the team: at once, at their next login,
// or when they join later. A command reward would reach only the player who pressed CLAIM. Each player gets it once.
// Worlds from before this change: whoever already had the day-7 gift must not get a second one.
var VisitorHearts = Java.loadClass('com.skylore.hearts.world.HeartsAttachments')

// The dragon comes in over your head. Under a roof you would only hear it, so it waits until you are outside.
function waitsForTheSky(player) {
	if (String(player.level.dimension) != 'minecraft:overworld') return true
	if (player.level.canSeeSky(player.blockPosition())) return false
	if (player.tickCount % 200 === 10) player.setStatusMessage(Text.of('Something very large is passing overhead. Step outside.').gray())
	return true
}

var MOMENTS_VISITOR = {
	a_visitor: [
		"hearts gift",
	],
}

PlayerEvents.tick(function (event) {
	var player = event.player
	if (!player || player.tickCount % 20 !== 10 || !player.alive) return
	try {
		for (var stage in MOMENTS_VISITOR) {
			var seen = 'skylore_moment_' + stage
			if (player.persistentData.getBoolean(seen) || !player.stages.has(stage)) continue
			if (!VisitorHearts.get(player).firstSeedGiven() && waitsForTheSky(player)) continue
			player.persistentData.putBoolean(seen, true)
			if (VisitorHearts.get(player).firstSeedGiven()) continue
			for (var i = 0; i < MOMENTS_VISITOR[stage].length; i++) {
				player.server.runCommandSilent('execute as ' + player.uuid + ' at @s run ' + MOMENTS_VISITOR[stage][i])
			}
		}
	} catch (e) {
		console.warn('[skylore] 29_visitor.js: ' + e)
	}
})
