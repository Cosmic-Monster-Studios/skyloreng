// Tell every player once: ` opens the AR Menu; R reloads held guns.
PlayerEvents.loggedIn(function (event) {
	var player = event.player
	if (!player) return
	if (player.persistentData.skyloreArMenuTip) return

	event.server.scheduleInTicks(60, function () {
		try {
			if (!player || player.persistentData.skyloreArMenuTip) return
			player.tell(
				Text.of(
					'[Skylore] Press ` (grave key, left of 1) for the AR Menu — quests, map, gear, and more. Press R to reload a held gun.',
				),
			)
			player.persistentData.skyloreArMenuTip = 1
		} catch (err) {
			console.warn('[Skylore] ar_menu_tip failed: ' + err)
		}
	})
})

console.info('[Skylore] ar_menu_tip: loaded.')
