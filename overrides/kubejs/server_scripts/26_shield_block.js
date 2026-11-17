// Shield blocks -> quest book.
//
// In this pack a blocked hit damages the shield but never raises the vanilla stat
// minecraft:damage_blocked_by_shield (tested in game 2026-11-14), so a quest cannot watch it.
// This grants the silent advancement skylore:logged/shield_block when a player is hit while
// their raised shield covers the attack.

EntityEvents.beforeHurt(event => {
	const player = event.entity
	if (!player || !player.isPlayer() || typeof global.grantAdvancement !== 'function') return
	var covered = false
	try {
		covered = player.isDamageSourceBlocked(event.source)
	} catch (e) {
		covered = player.isBlocking()
	}
	if (covered) global.grantAdvancement(player, 'skylore:logged/shield_block')
})

console.info('[Skylore] shield_block: loaded.')
