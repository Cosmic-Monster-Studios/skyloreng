// Trans-Relocator: the one-trip device a contact hands over once their trial is done.
//
// First use: remembers where the player stands, builds the boss arena in the empty Trial Grounds
// dimension (skylore:trial_grounds) with the boss mod's own build command, and sends the player to
// it. If someone is already in that arena the player joins them and nothing is rebuilt.
// Second use, from inside an arena dimension: sends the player back. The device is used up only
// if the boss is beaten; leaving early keeps it.
// Matris Calyx has its own dimension (skylore_bosses:proto_world); the boss mod starts that fight itself. It never
// restarts a fight that was won, so the relocator does that for a player who still needs it.
//
// The hand-over itself is in 23_contacts.js. Arenas sit 1000 blocks apart on the x axis.

var RELOC_DIM = 'skylore:trial_grounds'
var RELOC_PROTO_DIM = 'skylore_bosses:proto_world'
var RELOC_Y = 100
var RELOC_UNLOAD_DELAY_TICKS = 1500
var RELOC_BOSSES = {
	amanita: { name: 'Amanita, the Hollow Bloom', cmd: 'skyloreamanita', x: 0, adv: 'skylore_bosses:amanita/bloom_wilted' },
	overhead: { name: 'Overhead', cmd: 'skyloreoverhead', x: 1000, adv: 'skylore_bosses:overhead/prototype_down' },
	static_deacon: { name: 'the Static Deacon', cmd: 'skyloredeacon', x: 2000, adv: 'skylore_bosses:static_deacon/deacon_silenced' },
	null_router: { name: 'the Null Router', cmd: 'skylorenullrouter', x: 3000, adv: 'skylore_bosses:null_router/queue_zero', keepUntil: 'skylore_bosses:null_router/no_misroute' },
	matris_calyx: { name: 'Matris Calyx', cmd: 'skylorecalyx', x: 0, adv: 'skylore_bosses:matris_calyx/bloom_slain', proto: true }
}

var RelocResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation')

function relocHasAdvancement(player, id) {
	try {
		var holder = player.server.getAdvancements().get(RelocResourceLocation.parse(id))
		if (!holder) return false
		return player.getAdvancements().getOrStartProgress(holder).isDone()
	} catch (e) {
		return false
	}
}

function relocDimOf(level) {
	// level.dimension prints as "ResourceKey[minecraft:dimension / <id>]" in this KubeJS build.
	var s = String(level.dimension)
	var cut = s.lastIndexOf(' / ')
	return cut < 0 ? s : s.substring(cut + 3).replace(']', '')
}

function relocInArena(dim) {
	return dim == RELOC_DIM || dim == RELOC_PROTO_DIM
}

// Whether another player is already at this boss's arena. Done in script: runCommandSilent's return
// value is 0 here even when the command matched, so it cannot be used as a test.
function relocArenaBusy(server, boss, except) {
	var players = server.players
	for (var i = 0; i < players.size(); i++) {
		var other = players.get(i)
		if (other.username == except) continue
		if (relocDimOf(other.level) != RELOC_DIM) continue
		var dx = other.x - boss.x
		if (dx * dx + other.z * other.z <= 200 * 200) return true
	}
	return false
}

// The boss mod's own lists of its arenas, to ask whether a fight is won.
var RELOC_ARENA_LISTS = { amanita: 'amanita.encounter.Hollows', overhead: 'overhead.encounter.OverheadYards', static_deacon: 'staticdeacon.encounter.Crypts', null_router: 'nullrouter.encounter.Vaults' }
var RelocBlockPos = Java.loadClass('net.minecraft.core.BlockPos')

// Whether the fight here is over. The boss mod doesn't start it again by itself (rematch in skylore_bosses-server.toml), so
// the next player gets a new one even if the winner is still inside.
function relocArenaWon(server, boss) {
	try {
		var lists = Java.loadClass('net.teamaof.skylorebosses.bosses.' + RELOC_ARENA_LISTS[boss.id])
		var arena = lists.get(server.getLevel(RelocResourceLocation.parse(RELOC_DIM))).nearest(new RelocBlockPos(boss.x, RELOC_Y, 0), 48)
		return arena !== null && String(arena.phase().id()) === 'cleared'
	} catch (e) {
		console.warn('[Skylore] trans_relocator: cannot tell whether the fight against ' + boss.name + ' is won: ' + e)
		return false
	}
}

var RelocMatris = null
try {
	RelocMatris = Java.loadClass('net.teamaof.skylorebosses.bosses.matriscalyx.encounter.MatrisEncounter')
} catch (e) {
	console.warn('[Skylore] trans_relocator: Matris Calyx fight not available, a won fight will not restart: ' + e)
}

// After somebody's win the arena stays won, and the next team would find it empty. Only a won fight is set up again:
// a fight somebody left halfway keeps its progress. With anyone inside it waits, because the heart would grow back around
// them. Then it returns true, so the newcomer can be told.
function relocRestartWonFight(player, boss) {
	if (RelocMatris === null || relocHasAdvancement(player, boss.keepUntil || boss.adv)) return false
	var arena = player.server.getLevel(RelocResourceLocation.parse(RELOC_PROTO_DIM))
	var fight = arena ? RelocMatris.get(arena) : null
	if (fight === null || String(fight.state()) !== 'VICTORY') return false
	var players = player.server.players
	for (var i = 0; i < players.size(); i++) if (relocDimOf(players.get(i).level) == RELOC_PROTO_DIM) return true
	fight.reset(arena, 'rematch')
	console.info('[Skylore] trans_relocator: Matris Calyx set up again for ' + player.username)
	return false
}

function relocGo(player, boss, dim) {
	var server = player.server
	var who = player.username
	var data = player.persistentData
	// Every boss has its own note that a trip there never got its way back, or the next trip to another boss would wipe it.
	// The first line is for older worlds, where only the last trip was written down.
	var last = String(data.getString('skylore_reloc_boss'))
	if (last.length > 0) data.putBoolean('skylore_reloc_out_' + last, true)
	// Never came back from here, and the boss is beaten: they died before going home and come for their things. No new
	// fight for that.
	var fetching = data.getBoolean('skylore_reloc_out_' + boss.id) && relocHasAdvancement(player, boss.keepUntil || boss.adv)
	data.putBoolean('skylore_reloc_out_' + boss.id, true)
	data.putString('skylore_reloc_dim', dim)
	data.putDouble('skylore_reloc_x', player.x)
	data.putDouble('skylore_reloc_y', player.y)
	data.putDouble('skylore_reloc_z', player.z)
	data.putString('skylore_reloc_boss', boss.id)
	// A rematch starts with the boss already beaten once: do not announce it as finished on arrival.
	data.putBoolean('skylore_reloc_told', relocHasAdvancement(player, boss.adv))
	var mustWait = false
	if (boss.proto) {
		mustWait = relocRestartWonFight(player, boss)
		// Only tp. The boss mod starts the Proto-World arena itself when a player arrives; its
		// start command builds an arena where the command is run, which here would be the overworld.
		server.runCommandSilent('execute as ' + who + ' at @s run ' + boss.cmd + ' tp')
	} else {
		var inDim = 'execute in ' + RELOC_DIM + ' '
		var at = boss.x + ' ' + RELOC_Y + ' 0'
		var busy = relocArenaBusy(server, boss, who) && !relocArenaWon(server, boss)
		server.runCommandSilent(inDim + 'run forceload add ' + (boss.x - 80) + ' -80 ' + (boss.x + 80) + ' 80')
		if (!busy && !fetching) server.runCommandSilent(inDim + 'run ' + boss.cmd + ' build ' + at)
		server.runCommandSilent(inDim + 'run tp ' + who + ' ' + boss.x + ' ' + (RELOC_Y + 40) + ' 0')
		server.runCommandSilent('execute as ' + who + ' at @s run ' + boss.cmd + ' tp')
		server.runCommandSilent('effect give ' + who + ' minecraft:slow_falling 10 0 true')
	}
	player.tell(Text.of('Trans-Relocator: arrived. ' + (fetching ? 'You already beat ' + boss.name + '. Fetch your things.' :
		mustWait ? 'This fight is won, and the winner is still in here. Come back once they have left.' : 'Waiting here: ' + boss.name + '.') +
		' Use the device again to go back.').aqua())
}

function relocReturn(player, item, itemBoss) {
	var server = player.server
	var who = player.username
	var data = player.persistentData
	// String(): getString hands back a Java string, whose .length is a method, not a number.
	var dim = String(data.getString('skylore_reloc_dim'))
	var bossId = String(data.getString('skylore_reloc_boss'))
	if (dim.length > 0) {
		server.runCommandSilent('execute in ' + dim + ' run tp ' + who + ' ' + data.getDouble('skylore_reloc_x') + ' ' +
			data.getDouble('skylore_reloc_y') + ' ' + data.getDouble('skylore_reloc_z'))
	} else {
		// No remembered place (the device changed hands, or data was lost): go to the world spawn.
		server.runCommandSilent('execute in minecraft:overworld run tp ' + who + ' ~ ~ ~')
		server.runCommandSilent('execute as ' + who + ' in minecraft:overworld run spreadplayers 0 0 0 32 false @s')
	}
	var boss = RELOC_BOSSES[bossId]
	if (boss && !boss.proto) {
		var inDim = 'execute in ' + RELOC_DIM + ' '
		// Keep the arena loaded for a while after leaving. The boss mod only takes its boss bar off a
		// player while the arena is ticking (7 seconds after a win, 60 after a fight is abandoned), so
		// unloading at once left the bar on screen at home.
		var release = inDim + 'run forceload remove ' + (boss.x - 80) + ' -80 ' + (boss.x + 80) + ' 80'
		server.scheduleInTicks(RELOC_UNLOAD_DELAY_TICKS, function () {
			if (!relocArenaBusy(server, boss, '')) server.runCommandSilent(release)
		})
	}
	data.putString('skylore_reloc_dim', '')
	data.putString('skylore_reloc_boss', '')
	if (boss) data.putBoolean('skylore_reloc_out_' + bossId, false)
	// Only a win uses the device up. Leaving early keeps it, so a retreat is not a lost trial. A boss with a harder
	// second goal (keepUntil) keeps it until that is done too.
	// Judged by the device in hand, not the remembered trip, so lost trip data cannot save a spent device.
	var beaten = relocHasAdvancement(player, itemBoss.adv)
	if (beaten && (!itemBoss.keepUntil || relocHasAdvancement(player, itemBoss.keepUntil))) {
		item.count--
		player.tell(Text.of('Trans-Relocator: home. The device is spent.').aqua())
	} else if (beaten) {
		player.tell(Text.of('Trans-Relocator: home. The device still works, if you want another try.').aqua())
	} else {
		player.tell(Text.of('Trans-Relocator: home. The fight is unfinished, so the device still works.').aqua())
	}
}

function relocRegister(id) {
	RELOC_BOSSES[id].id = id
	ItemEvents.rightClicked('skylore:trans_relocator_' + id, event => {
		const player = event.player
		const level = event.level
		if (!player || level.isClientSide()) return
		if (player.cooldowns.isOnCooldown(event.item.item)) return
		player.cooldowns.addCooldown(event.item.item, 100)
		var dim = relocDimOf(level)
		if (relocInArena(dim)) {
			relocReturn(player, event.item, RELOC_BOSSES[id])
		} else {
			relocGo(player, RELOC_BOSSES[id], dim)
		}
	})
}
relocRegister('amanita')
relocRegister('overhead')
relocRegister('static_deacon')
relocRegister('null_router')
relocRegister('matris_calyx')

// Tell a player in an arena once their boss is down.
PlayerEvents.tick(event => {
	const player = event.player
	if (!player || player.tickCount % 40 !== 0) return
	var data = player.persistentData
	var bossId = String(data.getString('skylore_reloc_boss'))
	if (bossId.length == 0 || data.getBoolean('skylore_reloc_told')) return
	var boss = RELOC_BOSSES[bossId]
	if (!boss || !relocInArena(relocDimOf(player.level))) return
	if (!relocHasAdvancement(player, boss.adv)) return
	data.putBoolean('skylore_reloc_told', true)
	player.tell(Text.of(boss.name + ' is finished. Use the Trans-Relocator again to go back.').gold())
})

console.info('[Skylore] trans_relocator: loaded.')
