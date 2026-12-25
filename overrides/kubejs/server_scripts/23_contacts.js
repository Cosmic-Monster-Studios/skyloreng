// Story contacts (Noven, John, Anthon, Amanita, Viridis) -> quest book.
//
// The contact NPCs are Easy NPC presets under data/easy_npc/preset/contacts/. Each carries the
// entity tags `skylore_contact` and `contact_<id>`. Right-clicking one grants the silent
// advancement skylore:npc/talked_<id>, which quests can use as a "find them and talk" task.
// Advancements, not QuestQueen triggers, so a talk before the quest opened still counts.
//
// Done here and not as an Easy NPC command action: config/easy_npc/security.cfg blocks unsafe
// NPC commands by default, and this does not depend on that setting.

var CONTACT_IDS = ['noven', 'john', 'anthon', 'amanita', 'viridis']

// Safety switch. The contacts spawn in their home structures (skylore_structures 0.2.0, tested
// 2026-11-14: all five within about 4,500 blocks of spawn in two worlds). If the homes ever stop
// generating, set this to false: every player is then granted the humanoid contacts' talk
// advancements on login, so the quests that ask for them (Noven's Terms, John's Shopping List,
// Time with Friends) still complete.
var CONTACT_HOMES_LIVE = true
var CONTACT_TALK_QUESTS = ['noven', 'john', 'anthon']

PlayerEvents.loggedIn(event => {
	if (CONTACT_HOMES_LIVE || typeof global.grantAdvancement !== 'function') return
	for (var i = 0; i < CONTACT_TALK_QUESTS.length; i++) {
		global.grantAdvancement(event.player, 'skylore:npc/talked_' + CONTACT_TALK_QUESTS[i])
	}
})

function contactIdOf(entity) {
	if (!entity || !entity.tags || !entity.tags.contains('skylore_contact')) return null
	for (var i = 0; i < CONTACT_IDS.length; i++) {
		if (entity.tags.contains('contact_' + CONTACT_IDS[i])) return CONTACT_IDS[i]
	}
	return null
}

// Which boss each contact's Trans-Relocator leads to. The contact hands it over the first time the
// player talks to them after finishing their trial (advancement skylore:npc/trial_<id>, a reward of
// the trial quest) and holds the stages in CONTACT_RELOCATOR_GATES. skylore:npc/relocator_<id>
// records that it was given.
var CONTACT_RELOCATORS = {
	viridis: 'amanita',
	noven: 'overhead',
	john: 'static_deacon',
	anthon: 'null_router',
	amanita: 'matris_calyx'
}
var ContactResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation')

function contactHasAdvancement(player, id) {
	try {
		var holder = player.server.getAdvancements().get(ContactResourceLocation.parse(id))
		if (!holder) return false
		return player.getAdvancements().getOrStartProgress(holder).isDone()
	} catch (e) {
		return false
	}
}

// When each relocator is handed over. A contact gives it once the player
// holds every listed stage (any one of a list inside a list) and, where trial is true, has finished
// the contact's trial quest. Amanita's Matris Calyx relocator needs only the Earth Spirit path, so
// that ending never depends on her optional fight.
var CONTACT_RELOCATOR_GATES = {
	viridis: { trial: true, stages: [] },
	noven: { trial: true, stages: ['mekanism_steel_machines', 'ignis_history'] },
	john: { trial: true, stages: ['church_of_ender'] },
	anthon: { trial: true, stages: [['ae2_network_core', 'refined_storage_network']] },
	amanita: { trial: false, stages: ['path_spirit'] }
}
// Relocators to a required or ending boss are handed over again if the player has none and the
// boss is not beaten yet (a death in the arena drops it). Others are given once.
// Somebody who beat the boss and died before going home gets one more, because their things are still in there.
var CONTACT_REISSUE_UNTIL = {
	viridis: 'skylore_bosses:amanita/bloom_wilted',
	noven: 'skylore_bosses:overhead/prototype_down',
	john: 'skylore_bosses:static_deacon/deacon_silenced',
	// Until the run without a misroute (Clean Routing), so that quest can be tried again after the win.
	anthon: 'skylore_bosses:null_router/no_misroute',
	amanita: 'skylore_bosses:matris_calyx/bloom_slain'
}

function contactGateOpen(player, id) {
	var gate = CONTACT_RELOCATOR_GATES[id]
	if (!gate) return false
	if (gate.trial && !contactHasAdvancement(player, 'skylore:npc/trial_' + id)) return false
	for (var i = 0; i < gate.stages.length; i++) {
		var need = gate.stages[i]
		if (Array.isArray(need)) {
			var any = false
			for (var j = 0; j < need.length; j++) if (player.stages.has(need[j])) any = true
			if (!any) return false
		} else if (!player.stages.has(need)) return false
	}
	return true
}

function contactHandOver(player, id) {
	var boss = CONTACT_RELOCATORS[id]
	if (!boss) return
	if (!contactGateOpen(player, id)) return
	var relocatorId0 = 'skylore:trans_relocator_' + boss
	// The "already given" record is the player's own data, so it cannot disagree with the inventory
	// the way a revoked or lost advancement could. The advancement is granted too, for quests.
	if (player.persistentData.getBoolean('skylore_relocator_given_' + id)) {
		var until = CONTACT_REISSUE_UNTIL[id]
		// Set when a trip starts and cleared when they use the device to go home (25_trans_relocator.js). The second one is
		// the last trip, the only one written down in older worlds.
		var neverCameBack = player.persistentData.getBoolean('skylore_reloc_out_' + boss) || String(player.persistentData.getString('skylore_reloc_boss')) == boss
		if (!until || (contactHasAdvancement(player, until) && !neverCameBack)) return
		if (player.inventory.count(relocatorId0) > 0) return
		console.info('[Skylore] contacts: re-issuing ' + relocatorId0 + ' to ' + player.username)
	}
	// player.give, not a give command: runCommandSilent reported 0 here even when the command worked.
	var relocatorId = 'skylore:trans_relocator_' + boss
	if (!Item.exists(relocatorId)) {
		console.warn('[Skylore] contacts: missing item ' + relocatorId + ', hand-over skipped')
		return
	}
	player.give(Item.of(relocatorId))
	if (id == 'viridis' && !player.persistentData.getBoolean('skylore_relocator_given_viridis')) player.give(Item.of('minecraft:lantern', 16))
	player.persistentData.putBoolean('skylore_relocator_given_' + id, true)
	global.grantAdvancement(player, 'skylore:npc/relocator_' + id)
	player.tell(Text.of('You are handed a Trans-Relocator. Use it to go, and use it again to come back.').aqua())
}

// Noven lends the Block of Massive Mass twice (Noven's Terms, The Block Returns) and it has no recipe, so he
// replaces a lost one until it has been handed back.
var BLOCK_OF_MASSIVE_MASS = 'skylore:block_of_massive_mass'
var ContactProgress = null
try {
	ContactProgress = Java.loadClass('dev.aof.questqueen.progress.ProgressService')
} catch (e) {
	console.warn('[Skylore] contacts: QuestQueen progress not available, Noven will not replace a lost block: ' + e)
}

// Whether the player's team has done this step of a quest: a task's number, 'tile' for the whole quest, or 'claimed'. The
// quest itself can still be waiting for its other steps or for CLAIM.
function contactStepDone(player, quest, step) {
	return ContactProgress.snapshot(player).taskCompleted(quest, String(step))
}

// Marks the quest book pays as a reward, each with its quest. Such a reward goes only to whoever presses CLAIM, and the
// contacts and the tracer go by these marks. So everybody else gets theirs once the quest is claimed in the book they play
// with: their team's, or after leaving it their own, which keeps what the team was paid while they were in it.
var CONTACT_MARKS = {
	rumor_anthon: 'skylore:named_contacts/first_contact_orders',
	rumor_amanita: 'skylore:the_crossroads/path_of_the_earth_spirit',
	trial_viridis: 'skylore:named_contacts/lucky_you',
	trial_noven: 'skylore:smoke_and_steel/an_encore',
	trial_john: 'skylore:the_church/fight_the_man',
	trial_anthon: 'skylore:null_router/a_star_for_the_hermit'
}

function contactTeamMarks(player) {
	if (ContactProgress === null || typeof global.grantAdvancement !== 'function') return
	for (var mark in CONTACT_MARKS) {
		if (contactStepDone(player, CONTACT_MARKS[mark], 'claimed')) global.grantAdvancement(player, 'skylore:npc/' + mark)
	}
}

PlayerEvents.tick(event => {
	if (event.player.tickCount % 200 === 0) contactTeamMarks(event.player)
})

function contactReplaceBlock(player) {
	if (ContactProgress === null) return
	var first = contactStepDone(player, 'skylore:named_contacts/noven_s_terms', 'claimed') && !contactStepDone(player, 'skylore:named_contacts/noven_files_a_report', 'tile') &&
		!contactStepDone(player, 'skylore:named_contacts/noven_files_a_report', 0)
	var again = contactStepDone(player, 'skylore:smoke_and_steel/the_block_returns', 'claimed') && !contactStepDone(player, 'skylore:smoke_and_steel/an_encore', 'tile') &&
		!contactStepDone(player, 'skylore:smoke_and_steel/an_encore', 4)
	if (!first && !again) return
	if (player.inventory.count(BLOCK_OF_MASSIVE_MASS) > 0) return
	player.give(Item.of(BLOCK_OF_MASSIVE_MASS))
	player.tell(Text.of('Noven has another Block of Massive Mass sent up. It goes on your account.').gold())
}

ItemEvents.entityInteracted(event => {
	const player = event.player
	if (!player || event.hand != 'MAIN_HAND') return
	var id = contactIdOf(event.target)
	if (!id || typeof global.grantAdvancement !== 'function') return
	global.grantAdvancement(player, 'skylore:npc/talked_' + id)
	contactTeamMarks(player)
	contactHandOver(player, id)
	if (id == 'noven') contactReplaceBlock(player)
})

// Spawning. Each contact home in skylore_structures holds one minecraft:marker entity at the NPC's
// standing place, tagged skylore_npc_spot and skylore_contact_<id>, facing the way the NPC should.
// When a player is in range and no NPC of that contact is near the marker, the contact's preset is
// imported there and turned to the marker's facing. The marker stays, so a contact that is ever
// lost (a /kill, a bad chunk save) comes back the next time someone visits.
var CONTACT_SPAWN_RANGE = 64
var CONTACT_HOME_RADIUS = 32
var CONTACT_SPAWN_EVERY_TICKS = 100
var contactSpawnTicks = 0

ServerEvents.tick(event => {
	const server = event.server
	// Own counter: server.tickCount is not a number in this KubeJS build, so a modulo on it never fires.
	contactSpawnTicks++
	if (contactSpawnTicks % CONTACT_SPAWN_EVERY_TICKS !== 0) return
	for (var i = 0; i < CONTACT_IDS.length; i++) {
		var id = CONTACT_IDS[i]
		var marker = '@e[type=minecraft:marker,tag=skylore_npc_spot,tag=skylore_contact_' + id + ',distance=..' + CONTACT_SPAWN_RANGE + ']'
		var each = 'execute at @a as ' + marker + ' at @s '
		server.runCommandSilent(each + 'unless entity @e[tag=contact_' + id + ',distance=..' + CONTACT_HOME_RADIUS + '] run easy_npc preset import_new data easy_npc:preset/contacts/' + id + '.npc.snbt ~ ~ ~')
		// Face a newly placed NPC the way the marker faces, once.
		var fresh = '@e[tag=contact_' + id + ',tag=!skylore_placed,distance=..2,limit=1,sort=nearest]'
		server.runCommandSilent(each + 'rotated as @s run tp ' + fresh + ' ~ ~ ~ ~ ~')
		server.runCommandSilent(each + 'run tag ' + fresh + ' add skylore_placed')
	}
})

console.info('[Skylore] contacts: loaded.')
