// Trans-Relocator: the one-trip device a contact hands over once their trial is done.
//
// First use: remembers where the player stands, builds the boss arena in the empty Trial Grounds
// dimension (skylore:trial_grounds) with the boss mod's own build command, and sends the player to
// it. If someone is already in that arena the player joins them and nothing is rebuilt.
// Second use, from inside an arena dimension: sends the player back. The device is used up only
// if the boss is beaten; leaving early keeps it.
// Matris Calyx has its own dimension (skylore_bosses:proto_world); the boss mod starts that fight itself.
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
	null_router: { name: 'the Null Router', cmd: 'skylorenullrouter', x: 3000, adv: 'skylore_bosses:null_router/queue_zero' },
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

function relocGo(player, boss, dim) {
	var server = player.server
	var who = player.username
	var data = player.persistentData
	data.putString('skylore_reloc_dim', dim)
	data.putDouble('skylore_reloc_x', player.x)
	data.putDouble('skylore_reloc_y', player.y)
	data.putDouble('skylore_reloc_z', player.z)
	data.putString('skylore_reloc_boss', boss.id)
	data.putBoolean('skylore_reloc_told', false)
	if (boss.proto) {
		// Only tp. The boss mod starts the Proto-World arena itself when a player arrives; its
		// start command builds an arena where the command is run, which here would be the overworld.
		server.runCommandSilent('execute as ' + who + ' at @s run ' + boss.cmd + ' tp')
	} else {
		var inDim = 'execute in ' + RELOC_DIM + ' '
		var at = boss.x + ' ' + RELOC_Y + ' 0'
		var busy = relocArenaBusy(server, boss, who)
		server.runCommandSilent(inDim + 'run forceload add ' + (boss.x - 80) + ' -80 ' + (boss.x + 80) + ' 80')
		if (!busy) server.runCommandSilent(inDim + 'run ' + boss.cmd + ' build ' + at)
		server.runCommandSilent(inDim + 'run tp ' + who + ' ' + boss.x + ' ' + (RELOC_Y + 40) + ' 0')
		server.runCommandSilent('execute as ' + who + ' at @s run ' + boss.cmd + ' tp')
		server.runCommandSilent('effect give ' + who + ' minecraft:slow_falling 10 0 true')
	}
	player.tell(Text.of('Trans-Relocator: arrived. ' + boss.name + ' is here. Use the device again to go back.').aqua())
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
	// Only a win uses the device up. Leaving early keeps it, so a retreat is not a lost trial.
	// Judged by the device in hand, not the remembered trip, so lost trip data cannot save a spent device.
	if (relocHasAdvancement(player, itemBoss.adv)) {
		item.count--
		player.tell(Text.of('Trans-Relocator: home. The device is spent.').aqua())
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
