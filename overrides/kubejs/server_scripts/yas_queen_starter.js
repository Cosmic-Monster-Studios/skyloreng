// First join only: Yas Queen (spacegats) + 48 energy cells.
// TaCZ 1.21 GunItemBuilder.build requires HolderLookup.Provider (registryAccess).
// Kit must stay ProgressiveStages-usable: do not gate tacz:ammo / modern_kinetic_gun behind armorer_m67.

PlayerEvents.loggedIn(function (event) {
	var player = event.player
	if (!player) return
	if (player.persistentData.skyloreYasQueenKit) return

	try {
		var RL = Java.loadClass('net.minecraft.resources.ResourceLocation')
		var GunBuilder = Java.loadClass('com.tacz.guns.api.item.builder.GunItemBuilder')
		var AmmoBuilder = Java.loadClass('com.tacz.guns.api.item.builder.AmmoItemBuilder')
		var access = player.server.registryAccess()

		var gun = GunBuilder.create().setId(RL.parse('spacegats:yas_queen')).build(access)
		var ammo = AmmoBuilder.create().setId(RL.parse('spacegats:energy_cell')).setCount(48).build()

		player.give(gun)
		player.give(ammo)
		player.persistentData.skyloreYasQueenKit = 1
		console.info('[Skylore] yas_queen_starter: gave kit to ' + player.username)
	} catch (err) {
		console.warn('[Skylore] yas_queen_starter failed for ' + player.username + ': ' + err)
	}
})

console.info('[Skylore] yas_queen_starter: loaded.')
