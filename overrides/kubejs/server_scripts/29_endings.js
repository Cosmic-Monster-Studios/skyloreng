// kubejs/server_scripts/29_endings.js
// What each ending shows.
// The quest rewards a stage, because QuestQueen gives a stage to every member of the team: at once, at their next login,
// or when they join later. A command reward would reach only the player who pressed CLAIM. Each player gets it once.
var MOMENTS_ENDINGS = {
	epilogue_spirit: [
		"title @s times 20 200 60",
		"title @s subtitle {\"text\":\"Phlox, this is Fleet. We hear you.\",\"color\":\"gray\"}",
		"title @s title {\"text\":\"REPLY RECEIVED\",\"color\":\"gold\"}",
		"playsound minecraft:block.beacon.activate master @s",
		"tellraw @s {\"text\":\"Every call you sent came through at once. We have your position. We are on our way.\",\"color\":\"gold\"}",
	],
	epilogue_calyx: [
		"title @s times 20 200 60",
		"title @s subtitle {\"text\":\"Nobody is calling now.\",\"color\":\"gray\"}",
		"title @s title {\"text\":\"THE FARM GROWS\",\"color\":\"green\"}",
		"playsound minecraft:block.beacon.activate master @s",
	],
}

PlayerEvents.tick(function (event) {
	var player = event.player
	if (!player || player.tickCount % 20 !== 10 || !player.alive) return
	try {
		for (var stage in MOMENTS_ENDINGS) {
			var seen = 'skylore_moment_' + stage
			if (player.persistentData.getBoolean(seen) || !player.stages.has(stage)) continue
			player.persistentData.putBoolean(seen, true)
			for (var i = 0; i < MOMENTS_ENDINGS[stage].length; i++) {
				player.server.runCommandSilent('execute as ' + player.uuid + ' at @s run ' + MOMENTS_ENDINGS[stage][i])
			}
		}
	} catch (e) {
		console.warn('[skylore] 29_endings.js: ' + e)
	}
})
