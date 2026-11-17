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
// the trial quest in Names Worth Knowing). skylore:npc/relocator_<id> records that it was given.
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

function contactHandOver(player, id) {
	var boss = CONTACT_RELOCATORS[id]
	if (!boss) return
	if (!contactHasAdvancement(player, 'skylore:npc/trial_' + id)) return
	// The "already given" record is the player's own data, so it cannot disagree with the inventory
	// the way a revoked or lost advancement could. The advancement is granted too, for quests.
	if (player.persistentData.getBoolean('skylore_relocator_given_' + id)) return
	// player.give, not a give command: runCommandSilent reported 0 here even when the command worked.
	var relocatorId = 'skylore:trans_relocator_' + boss
	if (!Item.exists(relocatorId)) {
		console.warn('[Skylore] contacts: missing item ' + relocatorId + ', hand-over skipped')
		return
	}
	player.give(Item.of(relocatorId))
	player.persistentData.putBoolean('skylore_relocator_given_' + id, true)
	if (id == 'viridis') player.give(Item.of('minecraft:lantern', 16))
	global.grantAdvancement(player, 'skylore:npc/relocator_' + id)
	player.tell(Text.of('You are handed a Trans-Relocator. Use it to go, and use it again to come back.').aqua())
}

ItemEvents.entityInteracted(event => {
	const player = event.player
	if (!player || event.hand != 'MAIN_HAND') return
	var id = contactIdOf(event.target)
	if (!id || typeof global.grantAdvancement !== 'function') return
	global.grantAdvancement(player, 'skylore:npc/talked_' + id)
	contactHandOver(player, id)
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
