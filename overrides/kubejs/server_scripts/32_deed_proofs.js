// Proofs for things a player does that no advancement trigger can see.
// Each one grants a hidden tracking advancement once per player. The quest tiles read the advancement, so a deed done
// before the tile opened still counts. These are proofs, not gates: StageLock and QuestQueen do all the gating.
//
// Butchery changes its own blocks on the click itself. It listens at the same priority as KubeJS's own block events, and
// which of the two is told first changes from one launch to the next, so everything here asks to be first. It reads the
// block before Butchery touches it, looks again two ticks later, and grants only when the block really changed. The
// numbers are Butchery's `blockstate` property. On the hook, 1 is a whole body, 2 has lost its head and 3 its hide.
//
// - hook_hung             a hook that went up with a free block right under it, so a body fits
// - carcass_hung          a carcass put on the hook; it hangs in the block below
// - carcass_bled          a cleaver used on a hanging body that has not been drained (1)
// - carcass_skinned       a skinning knife used on a drained body
// - carcass_cut_down      the last part cut from a drained body, so the block is gone
// - carved_a_spit_roast   a knife or cleaver on a roasted pig (2), which leaves the spit empty (0)
// - opened_the_butchers_guide  the guide book used while it is the butcher's one
// - *_installed           implants the Robo Surgeon has put into the player
//
// Some things happen inside a window, where no click on a block tells them apart. These look at the window itself.
//
// - *_in_a_pot, planted_in_rich_soil   what a botany pot is growing when its window closes
// - *_running, qio_online   a Mekanism machine at work while its window is open
// - chemical_generator_burning, wind_generator_turning, advanced_solar_shining   a generator that is making power or has some
// - turbine_finished, fission_reactor_finished, fusion_reactor_finished   these have no window until they are whole
// - cell_charged_on_power              a cell filled up in a Charging Dock that has energy and no fuel
//
// Sentry Gentry knows whose he is when he comes into the world.
//
// - sentry_gentry_deployed
//
// A dock fits a ship's parts by itself, so parts also count when they are on the ship the player is standing on.
//
// - mooring_clamps_fitted, crew_seats_fitted, signal_flag_flown
//
// Skydock hands a click aboard a launched ship to the block by itself, and the game's own triggers never hear of it. So these
// also count by what the blocks aboard show. In dock and on the ground the click itself counts.
//
// - served_*, cut_a_flaxen_wheel, ate_rustic_loaf, ate_chocolate_pie   a helping or a bite is gone
// - rs_*, kitchen_access_point_linked   the block is online while its window is open
//
// The rest need another mod's own event. They live in a server script, not a startup script, so that nothing here
// touches another mod's classes while the mods are still being built.
//
// - leather_off_the_rack   an empty hand on a rack whose hide is cured (30)
// - cast_ignite            an Ars Nouveau spell with the Ignite glyph in it
// - cast_from_a_scroll     an Iron's Spells spell cast from a scroll, once the player has set down a Scroll Forge
// - walked_through_a_door  the player entered a Tempad door
// - scanned_with_<module>  a scan went out with that Scannable module in the scanner's top row
// - fired_a_hole_puncher   Space Gats' own event for a shot

function deedGrant(player, name) {
	if (typeof global.grantAdvancement !== 'function') return false
	return global.grantAdvancement(player, 'skylore:logged/' + name)
}

function deedState(block) {
	try {
		return String(block.properties.get('blockstate'))
	} catch (e) {
		return ''
	}
}

// Patchouli has a trigger for this (patchouli:open_book), but version 93 fires it on an object nothing listens to.
ItemEvents.rightClicked('patchouli:guide_book', function (event) {
	if (String(event.item.get('patchouli:book')) === 'butchery:butchers_guide') deedGrant(event.player, 'opened_the_butchers_guide')
})

// A botany pot is planted in its window: soil in slot 0, seed in slot 1. Its slots belong to the pot, which knows whether
// that soil suits that seed.
function deedPot(event) {
	var player = event.player
	var pot = event.inventoryContainer.getSlot(0).container
	var crop = pot.getOrInvalidateCrop()
	if (crop === null || !crop.isGrowthSustained(pot.getRecipeContext(), player.level)) return
	var seed = pot.getSeedItem()
	if (seed.hasTag('minecraft:saplings')) deedGrant(player, 'sapling_in_a_pot')
	if (String(seed.id) === 'minecraft:glow_berries') deedGrant(player, 'glow_berries_in_a_pot')
	if (/^farmersdelight:rich_soil/.test(String(pot.getSoilItem().id))) deedGrant(player, 'planted_in_rich_soil')
}
PlayerEvents.inventoryClosed('botanypots:basic_pot_menu', deedPot)
PlayerEvents.inventoryClosed('botanypots:hopper_pot_menu', deedPot)

// Mekanism machines hand out their machine through the open window. Two looks a second, and none at all while no window
// is open.
var DEED_RUNNING = {
	'mekanism:crusher': 'crusher_running',
	'mekanism:osmium_compressor': 'osmium_compressor_running',
	'mekanism:digital_miner': 'digital_miner_running',
	'mekanism:purification_chamber': 'purification_chamber_running',
	'mekanism:chemical_injection_chamber': 'injection_chamber_running',
	'mekanism:combiner': 'combiner_running',
	'mekanism:precision_sawmill': 'precision_sawmill_running',
	'mekanism:qio_dashboard': 'qio_online',
	'mekanismgenerators:gas_burning_generator': 'chemical_generator_burning',
	'mekanismgenerators:bio_generator': 'chemical_generator_burning',
	'mekanismgenerators:wind_generator': 'wind_generator_turning',
	'mekanismgenerators:advanced_solar_generator': 'advanced_solar_shining',
}

var DEED_WHOLE = [[/^mekanismgenerators:turbine_/, 'turbine_finished'], [/^mekanismgenerators:fission_reactor_/, 'fission_reactor_finished'], [/^mekanismgenerators:fusion_reactor_/, 'fusion_reactor_finished']]

// Slots 0 to 3 of the Charging Dock hold cells and slot 4 the fuel. A new cell is full, so the same look must have seen one
// that was not. The cell's own name is kept until then, so a full one of another kind does not count for it.
var deedCharging = {}
function deedDock(player, menu) {
	if (!menu.getSlot(4).getItem().isEmpty()) {
		delete deedCharging[player.uuid]
		return
	}
	var was = deedCharging[player.uuid]
	if (!was || was.menu !== menu.containerId) was = deedCharging[player.uuid] = { menu: menu.containerId, low: {} }
	for (var i = 0; i < 4; i++) {
		var cell = menu.getSlot(i).getItem()
		if (cell.isEmpty()) {
			delete was.low[i]
		} else if (cell.has('spacegats:cell')) {
			if (menu.energy() > 0) was.low[i] = String(cell.id)
		} else if (was.low[i] === String(cell.id)) {
			deedGrant(player, 'cell_charged_on_power')
		}
	}
}

function deedWindow(player) {
	var menu = player.containerMenu
	if (menu === player.inventoryMenu) return
	if (menu.getTileEntity) {
		var machine = menu.getTileEntity()
		if (!machine) return
		var id = String(machine.getBlockState().getBlock().id)
		for (var i = 0; i < DEED_WHOLE.length; i++) {
			if (DEED_WHOLE[i][0].test(id) && machine.getMultiblock().isFormed()) deedGrant(player, DEED_WHOLE[i][1])
		}
		// a generator stands still once its own store is full, and nothing but the generator fills that store
		var made = /^mekanismgenerators:\w+_generator$/.test(id) && machine.getEnergyContainer().getEnergy() > 0
		if (!made && (!machine.getActive || !machine.getActive())) return
		var factory = /^mekanism:(advanced|elite)_\w+_factory$/.exec(id)
		if (factory) deedGrant(player, factory[1] + '_factory_running')
		else if (DEED_RUNNING[id]) deedGrant(player, DEED_RUNNING[id])
	} else if (/\.DockMenu@/.test(String(menu))) {
		deedDock(player, menu)
	} else {
		deedAboardWindow(player, menu)
	}
}

var DeedShips = null
var DeedStates = null
var DeedTally = null
try {
	DeedShips = Java.loadClass('dev.skydock.ship.ShipManager')
	DeedStates = Java.loadClass('java.util.HashSet')
	DeedTally = Java.loadClass('java.util.Collections')
} catch (e) {
	DeedShips = null
	console.warn('[Skylore] deed_proofs: Skydock not available, nothing on a ship will count: ' + e)
}
// The proof, how many blocks it takes and what each has to show.
var DEED_ABOARD = {
	'skydock:mooring_clamp': ['mooring_clamps_fitted', 2, /./],
	'skydock:seat': ['crew_seats_fitted', 2, /./],
	'skydock:signal_flag': ['signal_flag_flown', 1, /./],
	'farmersdelight:shepherds_pie_block': ['served_shepherds_pie', 1, /servings=[0-3]\b/],
	'farmersdelight:roast_chicken_block': ['served_roast_chicken', 1, /servings=[0-3]\b/],
	'farmersdelight:honey_glazed_ham_block': ['served_honey_glazed_ham', 1, /servings=[0-3]\b/],
	'brewinandchewin:flaxen_cheese_wheel': ['cut_a_flaxen_wheel', 1, /servings=[0-2]\b/],
	'cookscollection:rustic_loaf': ['ate_rustic_loaf', 1, /bites=[1-9]/],
	'farmersdelight:chocolate_pie': ['ate_chocolate_pie', 1, /bites=[1-9]/],
}
var DEED_DYED = '(?:(?:white|orange|magenta|light_blue|yellow|lime|pink|gray|light_gray|cyan|purple|blue|brown|green|red|black)_)?'
var DEED_ABOARD_WINDOWS = {
	GridContainerMenu: ['rs_grid_online', new RegExp('\\{refinedstorage:' + DEED_DYED + 'grid\\}.*active=true')],
	PatternGridContainerMenu: ['rs_pattern_grid_online', new RegExp('\\{refinedstorage:' + DEED_DYED + 'pattern_grid\\}.*active=true')],
	AutocrafterContainerMenu: ['rs_autocrafter_online', new RegExp('\\{refinedstorage:' + DEED_DYED + 'autocrafter\\}.*active=true')],
	ControllerContainerMenu: ['rs_controller_powered', new RegExp('\\{refinedstorage:' + DEED_DYED + 'controller\\}.*energy_type=(?:near_)?on')],
	KitchenAccessPointContainerMenu: ['kitchen_access_point_linked', /\{refinedcooking:kitchen_access_point\}.*connected=true.*has_card=true/],
}

function deedShip(player) {
	var ship = DeedShips === null ? null : DeedShips.attachedShip(player)
	return ship === null || ship.wrecked || String(ship.kind) !== 'PLAYER' ? null : ship
}

// A hull has thousands of blocks but few different ones. Each kind comes once, written as Block{mod:name}[property=value,...].
function deedEachKind(ship, look) {
	var it = new DeedStates(ship.blocks.values()).iterator()
	while (it.hasNext()) {
		var state = it.next()
		if (look(String(state), state)) return
	}
}

// Two looks a second, but only at a hull that has changed since this player's last look.
var deedHullSeen = {}
function deedAboard(player) {
	var ship = deedShip(player)
	if (ship === null) return
	var seen = ship.id + '/' + ship.revision
	if (deedHullSeen[player.uuid] === seen) return
	deedHullSeen[player.uuid] = seen
	var found = {}
	deedEachKind(ship, function (shown, state) {
		var id = shown.substring(6, shown.indexOf('}'))
		var part = DEED_ABOARD[id]
		if (!part || !part[2].test(shown)) return
		found[id] = (found[id] || 0) + DeedTally.frequency(ship.blocks.values(), state)
		if (found[id] >= part[1]) deedGrant(player, part[0])
	})
}

function deedAboardWindow(player, menu) {
	var name = /(\w+)@/.exec(String(menu))
	var part = name ? DEED_ABOARD_WINDOWS[name[1]] : null
	if (!part || player.isAdvancementDone('skylore:logged/' + part[0])) return
	var ship = deedShip(player)
	if (ship === null) return
	deedEachKind(ship, function (shown) {
		return part[1].test(shown) && (deedGrant(player, part[0]) || true)
	})
}

PlayerEvents.tick(function (event) {
	var player = event.player
	if (player.tickCount % 10 === 7) {
		try {
			deedWindow(player)
		} catch (e) {
			console.warn('[Skylore] deed_proofs: window: ' + e)
		}
	}
	if (player.tickCount % 10 === 1) {
		try {
			deedAboard(player)
		} catch (e) {
			console.warn('[Skylore] deed_proofs: ship: ' + e)
		}
	}
})

// Cyberware keeps what is installed in the player's own data, and says so to nobody.
var DeedCyberware = null
try {
	DeedCyberware = Java.loadClass('com.maxwell.cyber_ware_port.common.capability.CyberwareCapabilityProvider').CYBERWARE_DATA
} catch (e) {
	console.warn('[Skylore] deed_proofs: Cyberware not available, its quests cannot complete: ' + e)
}
var DEED_IMPLANTS = {
	cybereyes_installed: ['cybereyes'],
	cyberleg_installed: ['cyberlimbs_cyberleg_left', 'cyberlimbs_cyberleg_right'],
	cyberarm_installed: ['cyberlimbs_cyberarm_left', 'cyberlimbs_cyberarm_right'],
	dense_battery_installed: ['dense_battery'],
	solarskin_installed: ['skin_upgrades_solar_skin'],
}

PlayerEvents.tick(function (event) {
	var player = event.player
	if (DeedCyberware === null || player.tickCount % 40 !== 17) return
	var fitted = player.getData(DeedCyberware.get())
	for (var name in DEED_IMPLANTS) {
		var parts = DEED_IMPLANTS[name]
		for (var i = 0; i < parts.length; i++) {
			if (fitted.isCyberwareInstalled(Item.of('cyber_ware_port:' + parts[i]).item)) {
				deedGrant(player, name)
				break
			}
		}
	}
})

var deedEventsHeard = 0
function deedEvent(priority, className, handler) {
	try {
		NativeEvents.onEvent(priority, className, function (event) {
			try {
				handler(event)
			} catch (err) {
				console.warn('[Skylore] deed_proofs: ' + className + ': ' + err)
			}
		})
		deedEventsHeard++
	} catch (err) {
		console.warn('[Skylore] deed_proofs: ' + className + ' not available, its quests cannot complete: ' + err)
	}
}

// These events also reach the player's own client, so the side is checked before anything else.
function deedPlayer(entity) {
	return entity && entity.isPlayer() && !entity.level.isClientSide()
}

// Where a hook can end up after a click: on the block itself (a chain turns into one) or on any side of it.
var DEED_BESIDE = [[0, 0, 0], [0, -1, 0], [0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]
function deedHooks(level, pos) {
	return DEED_BESIDE.map(function (d) {
		var at = level.getBlock(pos.offset(d[0], d[1], d[2]))
		return String(at.id) === 'butchery:hook' && String(at.down.id) === 'minecraft:air'
	})
}

function deedButcher(player, level, pos, item) {
	var block = level.getBlock(pos)
	var id = String(block.id)
	var held = String(item.id)
	var state = deedState(block)
	var later = function (check) {
		player.server.scheduleInTicks(2, function () {
			check(level.getBlock(pos))
		})
	}
	if (held === 'butchery:hook') {
		var before = deedHooks(level, pos)
		later(function () {
			var now = deedHooks(level, pos)
			for (var i = 0; i < now.length; i++) {
				if (now[i] && !before[i]) {
					deedGrant(player, 'hook_hung')
					return
				}
			}
		})
	} else if (id === 'butchery:hook') {
		if (/_carcass$/.test(held)) {
			later(function (hook) {
				if (/_carcass$/.test(String(hook.down.id))) deedGrant(player, 'carcass_hung')
			})
		}
	} else if (id === 'butchery:skin_rack') {
		if (state === '30' && item.isEmpty()) deedGrant(player, 'leather_off_the_rack')
	} else if (id === 'butchery:wooden_spit_rotisserie') {
		if (state === '2' && item.hasTag('c:cleaver')) {
			later(function (spit) {
				if (deedState(spit) === '0') deedGrant(player, 'carved_a_spit_roast')
			})
		}
	} else if (/_carcass$/.test(id)) {
		// a kitchen knife is in both lists. Butchery lets it cut, never skin
		var cuts = item.hasTag('c:cleaver')
		var skins = item.hasTag('c:skinning_knives')
		if (id.indexOf('butchery:drained_') !== 0) {
			// the blade opens it, but the block looks the same until the blood is out
			if (cuts && state === '1') deedGrant(player, 'carcass_bled')
		} else if (cuts || skins) {
			later(function (now) {
				if (skins && state === '2' && deedState(now) === '3') deedGrant(player, 'carcass_skinned')
				if (cuts && String(now.id) === 'minecraft:air') deedGrant(player, 'carcass_cut_down')
			})
		}
	}
}

deedEvent('highest', 'net.neoforged.neoforge.event.entity.player.PlayerInteractEvent$RightClickBlock', function (event) {
	if (!deedPlayer(event.entity) || String(event.getHand()) !== 'MAIN_HAND') return
	deedButcher(event.entity, event.getLevel(), event.getPos(), event.getItemStack())
})

deedEvent('normal', 'com.hollingsworth.arsnouveau.api.event.SpellCastEvent', function (event) {
	if (!deedPlayer(event.entity)) return
	var it = event.spell.recipe().iterator()
	while (it.hasNext()) {
		if (String(it.next().getRegistryName()) === 'ars_nouveau:glyph_ignite') {
			deedGrant(event.entity, 'cast_ignite')
			return
		}
	}
})

deedEvent('normal', 'io.redspace.ironsspellbooks.api.events.SpellOnCastEvent', function (event) {
	if (!deedPlayer(event.entity)) return
	if (String(event.getCastSource()) !== 'SCROLL') return
	if (event.entity.isAdvancementDone('skylore:logged/scroll_forge_placed')) deedGrant(event.entity, 'cast_from_a_scroll')
})

deedEvent('normal', 'earth.terrarium.tempad.api.event.TimedoorEvent$Enter', function (event) {
	if (deedPlayer(event.getTeleportee())) deedGrant(event.getTeleportee(), 'walked_through_a_door')
})

EntityEvents.spawned('spacegats:sentry_gentry', function (event) {
	var owner = event.entity.getOwner()
	if (deedPlayer(owner)) deedGrant(owner, 'sentry_gentry_deployed')
})

deedEvent('normal', 'com.spacegats.event.GatFire', function (event) {
	if (deedPlayer(event.getShooter()) && String(event.getGunItemStack().id) === 'spacegats:hole_puncher') deedGrant(event.getShooter(), 'fired_a_hole_puncher')
})

var DeedScanner = null
try {
	DeedScanner = Java.loadClass('li.cil.scannable.common.inventory.ScannerContainer')
} catch (e) {
	console.warn('[Skylore] deed_proofs: Scannable not available, the scan quests cannot complete: ' + e)
}

deedEvent('normal', 'net.neoforged.neoforge.event.entity.living.LivingEntityUseItemEvent$Finish', function (event) {
	if (DeedScanner === null || String(event.getItem().id) !== 'scannable:scanner' || !deedPlayer(event.entity)) return
	var active = DeedScanner.of(event.getItem()).getActiveModules()
	for (var i = 0; i < active.getContainerSize(); i++) {
		var module = active.getItem(i)
		if (!module.isEmpty()) deedGrant(event.entity, 'scanned_with_' + String(module.id).split(':')[1])
	}
})

console.info('[Skylore] deed_proofs: butchery, implants (cyberware=' + (DeedCyberware !== null) + '), scanner (' + (DeedScanner !== null) + '), ships (' + (DeedShips !== null) + '), ' + deedEventsHeard + ' of 6 mod events')
