// Skylore's default keys, set through KeyBindJS (KeyBindJSEvents.modify).
// Each entry replaces the mod's own default key, so a fresh install starts on it and
// "Reset" in Controls returns to it. Keys already saved in a player's options.txt
// are loaded afterwards and win.
//
// Format: 'mapping name': 'key' or 'key+MODIFIER' (SHIFT, CONTROL, ALT).
// Key names are vanilla's, without the 'key.keyboard.' prefix: 'semicolon',
// 'right.alt', 'page.down', 'keypad.5', 'f4'. 'unknown' means unbound.
// Mapping names are the ones in options.txt, without the leading 'key_'.
// Keyboard keys only: KeyBindJS cannot set a mouse button.
const DEFAULT_KEYS = {
	'key.advancements': 'unknown',
	'iris.keybind.reload': 'unknown',
	'iris.keybind.toggleShaders': 'f8',
	'iris.keybind.shaderPackSelection': 'unknown',
	'key.paraglider.paragliderSettings': 'unknown',
	'supplementaries.keybind.quiver': 'home',
	'key.augment.zoom': 'unknown',
	'key.curios.open.desc': 'semicolon',
	'key.origins.secondary_active': 'f1',
	'key.origins.view_origin': 'unknown',
	'key.mekanism.head_mode': 'f7',
	'key.mekanism.chest_mode': 'f9',
	'key.mekanism.legs_mode': 'unknown',
	'key.mekanism.module_tweaker': 'unknown',
	'key.butchery.evokermaskpress': 'unknown',
	'key.butchery.pillagernosepress': 'unknown',
	'key.butchery.vindicatornosepress': 'unknown',
	'key.neovitae.edit_hud': 'unknown',
	'key.neovitae.lex_mode': 'unknown',
	'key.securitycraft.cameraZoomIn': 'unknown',
	'key.securitycraft.cameraZoomOut': 'unknown',
	'key.securitycraft.cameraEmitRedstone': 'unknown',
	'key.securitycraft.cameraActivateNightVision': 'unknown',
	'key.securitycraft.setDefaultViewingDirection': 'unknown',
	'key.ad_astra.toggle_suit_flight': 'm',
	'key.ad_astra.open_radio': 'unknown',
	'key.trashslot.toggle': 'end',
	'key.craftingtweaks.compress_stack': 'f12',
	'key.ars_nouveau.open_book': 'backslash',
	'key.ars_nouveau.selection_hud': 'comma',
	'key.immersive_aircraft.dismount': 'right.alt',
	'key.immersive_aircraft.mouse_control': 'page.down',
	'key.sophisticatedbackpacks.open_backpack': 'unknown',
	'key.skydock.release': 'apostrophe',
	'key.ftbchunks.map': 'f4',
	'key.cyber_ware_port.menu': 'page.up',
	'key.guideme.guide': 'unknown',
	'key.jade.config': 'unknown',
	'key.irons_spellbooks.spell_wheel': 'right.shift',
	'key.buildinggadgets2.settings_menu': 'unknown',
	'key.buildinggadgets2.range': 'unknown',
	'key.craftpresence.config_keycode.name': 'unknown',
	// Inventory Profiles Next does the sorting, so Inventory Essentials' own sort is unbound.
	'key.inventoryessentials.sort_inventory': 'unknown',
}

const $InputConstants = Java.loadClass('com.mojang.blaze3d.platform.InputConstants')

KeyBindJSEvents.modify(event => {
	Object.keys(DEFAULT_KEYS).forEach(name => {
		const mapping = KeyBindUtil.getKeyMapping(name)
		if (!mapping) {
			console.warn('[default_keybinds] no key mapping named ' + name)
			return
		}
		const parts = DEFAULT_KEYS[name].split('+')
		event.modifyKey(mapping, $InputConstants.getKey('key.keyboard.' + parts[0]).getValue())
		event.modifyModifier(mapping, KeyModifier.valueOf(parts[1] || 'NONE'))
	})
})
