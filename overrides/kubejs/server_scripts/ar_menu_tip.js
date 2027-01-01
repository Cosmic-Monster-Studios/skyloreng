// Fallback for the AR Menu hint.
// The real hint is the "AR LINK RESTORED" beat at the end of Skylore Islands' crash wake-up
// (crash_islands hud hint, turned on in config/skylore_islands-server.toml). When it plays, the mod
// gives the player the tag skylore_islands.hud_hint_shown.
// A player who never goes through the crash intro (an old world, a join that skips it) would never
// see it, so: two minutes after joining, if that tag is still missing, post the hint once here.
var SKYLORE_HUD_HINT_TAG = 'skylore_islands.hud_hint_shown'
var SKYLORE_HUD_HINT_DELAY = 20 * 120 // long enough for the crash cutscene and wake-up to finish

function skyloreHudHintSeen(player) {
	return player.persistentData.skyloreArMenuTip || player.tags.contains(SKYLORE_HUD_HINT_TAG)
}

PlayerEvents.loggedIn(function (event) {
	var player = event.player
	if (!player || skyloreHudHintSeen(player)) return

	event.server.scheduleInTicks(SKYLORE_HUD_HINT_DELAY, function () {
		try {
			if (!player || player.removed || skyloreHudHintSeen(player)) return
			player.persistentData.skyloreArMenuTip = 1
			player.tell(
				Text.of('[AR] ')
					.aqua()
					.bold()
					.append(Text.of('Press ` (grave key, left of 1) for the AR Menu: quests, map, gear. R reloads a held gun.').white()),
			)
			player.setStatusMessage(Text.of('Press ` for the AR Menu').aqua())
			var name = player.username
			event.server.runCommandSilent('playsound minecraft:block.beacon.activate master ' + name + ' ~ ~ ~ 0.6 1.4')
			event.server.runCommandSilent('playsound minecraft:block.note_block.chime master ' + name + ' ~ ~ ~ 1 1.6')
		} catch (err) {
			console.warn('[Skylore] ar_menu_tip failed: ' + err)
		}
	})
})

console.info('[Skylore] ar_menu_tip: loaded.')
