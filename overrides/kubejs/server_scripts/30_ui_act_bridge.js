// Skylore UI bridge, server side.
//
// Works out which act a player is in, the same way the quest book unlocks its act chapters, and
// sends it to that player's client on channel 'skylore_ui' as {act, fresh}. The client script
// (client_scripts/ui_act_bridge.js) writes it into FancyMenu variables. FancyMenu is client-only,
// so nothing here touches it. Keep this ladder and the act chapters' unlock conditions the same.

// ACT_LADDER:BEGIN
var ACT_LADDER = [{"act":5,"all":["automaton_network"]},{"act":4,"all":["church_of_ender","teknari_engineering"]},{"act":3,"any":["met_john","met_viridis"]},{"act":2,"all":["met_noven"]}]
// ACT_LADDER:END

function skyloreUiAct(player) {
	for (var i = 0; i < ACT_LADDER.length; i++) {
		var step = ACT_LADDER[i]
		var ok
		if (step.all) {
			ok = step.all.every(function (s) { return player.stages.has(s) })
		} else {
			ok = step.any.some(function (s) { return player.stages.has(s) })
		}
		if (ok) return step.act
	}
	return 1
}

// fresh is 1 only when the act rose while the player was online; joining never shows the act card.
PlayerEvents.loggedIn(function (event) {
	try {
		var player = event.player
		var act = skyloreUiAct(player)
		player.persistentData.putInt('skylore_ui_act', act)
		player.sendData('skylore_ui', { act: act, fresh: 0 })
	} catch (e) {
		console.warn('[skylore_ui] login: ' + e)
	}
})

PlayerEvents.tick(function (event) {
	var player = event.player
	if (!player || player.tickCount % 100 !== 0) return
	try {
		var act = skyloreUiAct(player)
		var stored = player.persistentData.getInt('skylore_ui_act')
		if (act === stored) return
		player.persistentData.putInt('skylore_ui_act', act)
		player.sendData('skylore_ui', { act: act, fresh: act > stored ? 1 : 0 })
	} catch (e) {
		console.warn('[skylore_ui] tick: ' + e)
	}
})
