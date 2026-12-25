// Skylore UI bridge, server side.
//
// Works out which act a player is in, the same way the quest book unlocks its act chapters, and
// sends it to that player's client on channel 'skylore_ui' as {act, fresh, goal}. The client script
// (client_scripts/ui_act_bridge.js) writes it into FancyMenu variables. FancyMenu is client-only,
// so nothing here touches it. Keep this ladder and the act chapters' unlock conditions the same.

// ACT_LADDER:BEGIN
var ACT_LADDER = [{"act":5,"all":["automaton_network"]},{"act":4,"all":["church_of_ender","teknari_engineering"]},{"act":3,"any":["met_john","met_viridis"]},{"act":2,"all":["met_noven"]}]
// ACT_LADDER:END

// The goal line on the HUD and in the pause menu: goal is the number of the first step that isn't done yet, counted
// from 1. Any of a step's quests ends it. Both endings need every step but the last, so none can be skipped. The texts
// are in the FancyMenu layouts, in the same order, plus one for when every step is done.
// GOAL_LADDER:BEGIN
var GOAL_LADDER = [
	["skylore:crash_landing_protocol/make_fire"],
	["skylore:crash_landing_protocol/subspace_transmitter"],
	["skylore:crash_landing_protocol/no_reply"],
	["skylore:pieces_of_atmos/assembled_not_grown"],
	["skylore:pieces_of_atmos/above_the_clouds"],
	["skylore:leaving_the_island/landfall"],
	["skylore:by_air/aircraft"],
	["skylore:windward/first_flight"],
	["skylore:named_contacts/time_with_friends"],
	["skylore:named_contacts/noven_files_a_report"],
	["skylore:assembly_floor/first_steel"],
	["skylore:star_chart/galaxy_scan"],
	["skylore:ignis_ascent/land_on_ignis"],
	["skylore:ignis_ashes/what_ignis_was"],
	["skylore:named_contacts/the_woken_approves"],
	["skylore:forbidden_knowledge/uncommon_ink"],
	["skylore:the_church/scroll_forge"],
	["skylore:smoke_and_steel/engineering_license"],
	["skylore:null_router/queue_zero"],
	["skylore:sealed_beyond/defeat_the_wither"],
	["skylore:the_gateway/find_the_stronghold"],
	["skylore:the_crossroads/hear_the_two_paths"],
	["skylore:proto_world/the_farm_stops", "skylore:the_crossroads/berry_futures_realised"]
]
// GOAL_LADDER:END

var SkyloreQuests = null
try {
	SkyloreQuests = Java.loadClass('dev.aof.questqueen.progress.ProgressService')
} catch (e) {
	console.warn('[skylore_ui] QuestQueen progress not available, the goal line stays on its first step: ' + e)
}

function skyloreUiGoal(player) {
	if (SkyloreQuests === null) return 1
	var progress = SkyloreQuests.snapshot(player)
	for (var i = 0; i < GOAL_LADDER.length; i++) {
		var done = GOAL_LADDER[i].some(function (quest) {
			var id = quest.split('/')
			return progress.tileCompleted(id[0], id[1])
		})
		if (!done) return i + 1
	}
	return GOAL_LADDER.length + 1
}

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
		var goal = skyloreUiGoal(player)
		player.persistentData.putInt('skylore_ui_act', act)
		player.persistentData.putInt('skylore_ui_goal', goal)
		player.sendData('skylore_ui', { act: act, fresh: 0, goal: goal })
	} catch (e) {
		console.warn('[skylore_ui] login: ' + e)
	}
})

PlayerEvents.tick(function (event) {
	var player = event.player
	if (!player || player.tickCount % 100 !== 0) return
	try {
		var act = skyloreUiAct(player)
		var goal = skyloreUiGoal(player)
		var stored = player.persistentData.getInt('skylore_ui_act')
		if (act === stored && goal === player.persistentData.getInt('skylore_ui_goal')) return
		player.persistentData.putInt('skylore_ui_act', act)
		player.persistentData.putInt('skylore_ui_goal', goal)
		player.sendData('skylore_ui', { act: act, fresh: act > stored ? 1 : 0, goal: goal })
	} catch (e) {
		console.warn('[skylore_ui] tick: ' + e)
	}
})
