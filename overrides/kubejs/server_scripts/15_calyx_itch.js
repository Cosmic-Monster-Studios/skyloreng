// Calyx easter egg: the first time the Calyx's effects take hold on a player, fire the
// 'calyx_itch' trigger. That reveal un-hides the Field Medicine tile 'patient_zero'
// (hidden_until {type: trigger, id: calyx_itch}) through the mod's own reveal path.
//
// Route note: the trigger goes through the mod command with the PLAYER's command source
// (QuestNpcApi.fireTrigger needs a player; a console source would fail getPlayerOrException).
// Guarded by player persistentData so it fires once per player, ever.

const CALYX_EFFECTS = [
	'immortuoscalyx:immortuos_contagion',
	'immortuoscalyx:immortuos_consumption',
	'immortuoscalyx:immortuos_blind'
]

function hasCalyxEffect(player) {
	try {
		// var, not const: nested-block consts are unreliable in this KubeJS/Rhino build.
		var reg = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
		// EntityPotionEffectsJS: getMap() -> Map<Holder<MobEffect>, MobEffectInstance>.
		var keys = player.potionEffects.map.keySet().toArray()
		for (var i = 0; i < keys.length; i++) {
			var id = String(reg.MOB_EFFECT.getKey(keys[i].value()))
			if (id.indexOf('immortuoscalyx:') === 0) return true
		}
		return false
	} catch (e) {
		console.error('[Skylore] calyx_itch probe failed: ' + e)
		return false
	}
}

PlayerEvents.tick(event => {
	const player = event.player
	if (!player || player.tickCount % 100 !== 0) return
	if (player.persistentData.getBoolean('calyx_itch_fired')) return
if (!hasCalyxEffect(player)) return
	player.persistentData.putBoolean('calyx_itch_fired', true)
	try {
		// var, not const: nested-block consts are unreliable in this KubeJS/Rhino build.
		var stack = player.createCommandSourceStack()
		player.server.getCommands().performPrefixedCommand(stack, 'questqueen trigger calyx_itch')
		console.info('[Skylore] calyx_itch: trigger fired for ' + player.username)
	} catch (e) {
		console.error('[Skylore] calyx_itch: trigger failed: ' + e)
	}
})

console.info('[Skylore] calyx_itch: loaded.')
