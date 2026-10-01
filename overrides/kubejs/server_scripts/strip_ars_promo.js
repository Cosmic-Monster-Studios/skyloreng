// Ars Nouveau grants a Starbuncle plush on first login while Makeship promo
// JSON is live (remote; not gated by spawnBook). Mark claimed + strip the item.
PlayerEvents.loggedIn(event => {
	const player = event.player
	player.persistentData.putBoolean('an_plush', true)

	const strip = () => {
		if (!player || !player.inventory) return
		player.inventory.clear('ars_nouveau:starbuncle_plush')
	}

	strip()
	// Ars may run its login handler after ours; clear again next tick.
	event.server.scheduleInTicks(1, strip)
})
