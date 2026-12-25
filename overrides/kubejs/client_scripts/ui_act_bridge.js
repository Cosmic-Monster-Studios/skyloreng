// Skylore UI bridge, client side.
//
// 1. Receives {act, fresh, goal} from server_scripts/30_ui_act_bridge.js and writes FancyMenu variables:
//    skylore_act, skylore_goal, and skylore_act_card_pending = 1 when an act opened while playing.
// 2. At login: skylore_session_start (Unix ms) and, on a new world or server, empties
//    skylore_seen_biomes so discovery toasts start over.
// 3. Switches FancyMenu customization on for each screen the first time it opens, once, and
//    remembers it in the list variable skylore_fm_enabled, so a player who turns it off keeps it off; if the title
//    screen itself reads as off (FancyMenu lost customizablemenus.txt), the list starts over once that session.
//    (FancyMenu only applies universal layouts to screens whose customization is on.)
// If FancyMenu is missing, everything here does nothing. Every handler catches its own errors:
// a throwing native-event handler would crash the game.

var SkyloreUi = { vars: null, custom: null, ArrayList: null }
try {
	SkyloreUi.vars = Java.loadClass('de.keksuccino.fancymenu.customization.variables.VariableHandler')
	SkyloreUi.custom = Java.loadClass('de.keksuccino.fancymenu.customization.ScreenCustomization')
	SkyloreUi.ArrayList = Java.loadClass('java.util.ArrayList')
} catch (e) {
	console.warn('[skylore_ui] FancyMenu not reachable: ' + e)
}

NetworkEvents.dataReceived('skylore_ui', function (event) {
	if (!SkyloreUi.vars) return
	try {
		var act = event.data.getInt('act')
		var fresh = event.data.getInt('fresh')
		var goal = event.data.getInt('goal')
		SkyloreUi.vars.setVariable('skylore_act', String(act))
		SkyloreUi.vars.setVariable('skylore_goal', String(goal))
		if (fresh === 1) SkyloreUi.vars.setVariable('skylore_act_card_pending', '1')
		console.info('[skylore_ui] act=' + act + ' fresh=' + fresh + ' goal=' + goal)
	} catch (e) {
		console.warn('[skylore_ui] data: ' + e)
	}
})

function skyloreUiWorldKey() {
	var server = Client.getSingleplayerServer()
	if (server) return 'world:' + server.getWorldData().getLevelName()
	var data = Client.getCurrentServer()
	return data ? 'server:' + data.ip : 'unknown'
}

ClientEvents.loggedIn(function (event) {
	if (!SkyloreUi.vars) return
	try {
		SkyloreUi.vars.setVariable('skylore_session_start', String(Date.now()))
		// a card left pending in another world (left before pausing) must not show here; login always sends fresh 0
		SkyloreUi.vars.setVariable('skylore_act_card_pending', '0')
		var key = skyloreUiWorldKey()
		if (String(SkyloreUi.vars.getVariableValue('skylore_world_key')) !== key) {
			SkyloreUi.vars.setList('skylore_seen_biomes', new SkyloreUi.ArrayList())
			// AR visor (2026-12-19): structures and materials are logged once per world; a death marker belongs to its world
			SkyloreUi.vars.setList('skylore_seen_structures', new SkyloreUi.ArrayList())
			SkyloreUi.vars.setList('skylore_seen_items', new SkyloreUi.ArrayList())
			SkyloreUi.vars.setVariable('skylore_bio_t', '0')
			SkyloreUi.vars.setVariable('skylore_world_key', key)
		}
	} catch (e) {
		console.warn('[skylore_ui] login: ' + e)
	}
})

NativeEvents.onEvent(Java.loadClass('net.neoforged.neoforge.client.event.ScreenEvent$Init$Post'), function (event) {
	if (!SkyloreUi.custom) return
	try {
		var screen = event.getScreen()
		if (!screen || SkyloreUi.custom.isScreenBlacklisted(screen)) return
		var name = String(screen).split('@')[0]
		var done = SkyloreUi.vars.getListEntries('skylore_fm_enabled')
		// the title screen is always meant to be customized; if it reads as off while remembered, FancyMenu lost its
		// customizablemenus.txt (modpack mode hides the bar a player could fix it with), so start the list over
		// once per session and only while FancyMenu's global switch is on (it also reads "off" for every screen when
		// that switch is off), so this can neither loop through reInitCurrentScreen nor undo a deliberate global off
		if (!SkyloreUi.titleChecked && done && done.contains(name) && name.indexOf('TitleScreen') >= 0 &&
			SkyloreUi.custom.isScreenCustomizationEnabled() && !SkyloreUi.custom.isCustomizationEnabledForScreen(screen)) {
			SkyloreUi.titleChecked = true
			SkyloreUi.vars.setList('skylore_fm_enabled', new SkyloreUi.ArrayList())
			done = null
		}
		if (done && done.contains(name)) return
		SkyloreUi.vars.addListEntry('skylore_fm_enabled', name, null, false, false)
		if (!SkyloreUi.custom.isCustomizationEnabledForScreen(screen)) {
			SkyloreUi.custom.setCustomizationForScreenEnabled(screen, true)
			SkyloreUi.custom.reInitCurrentScreen()
		}
	} catch (e) {
		console.warn('[skylore_ui] screen: ' + e)
	}
})
