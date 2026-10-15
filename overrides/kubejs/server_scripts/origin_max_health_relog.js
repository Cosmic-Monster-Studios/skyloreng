// Origins max_health modifiers apply after NBT load; current HP can stay clamped at 20.
// If the player looks "full vanilla" (health >= 20) but max is higher, top them up once.
// Wounded players below 20 are left alone.

PlayerEvents.loggedIn(function (event) {
	var player = event.player
	if (!player) return
	event.server.scheduleInTicks(20, function () {
		try {
			if (!player || !player.isAlive()) return
			var maxH = player.maxHealth
			var hp = player.health
			if (maxH > 20.5 && hp >= 19.5 && hp < maxH - 0.5) {
				player.health = maxH
				console.info(
					'[Skylore] origin_max_health_relog: restored ' +
						player.username +
						' to ' +
						maxH +
						' HP',
				)
			}
		} catch (err) {
			console.warn('[Skylore] origin_max_health_relog failed: ' + err)
		}
	})
})

console.info('[Skylore] origin_max_health_relog: loaded.')
