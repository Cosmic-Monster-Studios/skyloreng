// The two cures from Act I in the last fight. The Proto-World has an infection of its own (Skylore Bosses), and the
// syringes from Immortuos Calyx know nothing about it. In there, each one also takes 25 off it. A syringe uses itself up
// when you sneak and right-click, so nothing is taken here.

var PROTO_CURES = ['immortuoscalyx:anti_parasitic', 'immortuoscalyx:calyxanide']
var PROTO_CURE_AMOUNT = 25
var PROTO_CURE_COOLDOWN = 20

var ProtoInfection = null
try {
	ProtoInfection = Java.loadClass('net.teamaof.skylorebosses.bosses.matriscalyx.encounter.Infection')
} catch (e) {
	console.warn('[Skylore] proto_world_cures: Matris Calyx fight not available, the Act I cures do nothing there: ' + e)
}

ItemEvents.rightClicked(PROTO_CURES, event => {
	var player = event.player
	if (ProtoInfection === null || !player || player.level.isClientSide()) return
	if (String(player.level.dimension) !== 'skylore_bosses:proto_world' || !player.isShiftKeyDown()) return
	if (ProtoInfection.get(player) <= 0) return
	ProtoInfection.cure(player, PROTO_CURE_AMOUNT, null)
	player.cooldowns.addCooldown(event.item.item, PROTO_CURE_COOLDOWN)
})
