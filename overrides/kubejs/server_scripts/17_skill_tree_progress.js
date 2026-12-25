// Quest Queen Skills -> quest book.
//
// Quest Queen Skills has no advancement for learning a skill, so this reads the player's learned
// skills (SkillsService.get(player).points(), where a key always means learned) and grants the silent
// advancements the Crash Landing tiles "Spend a Skill Point" and "Specialist" ask for. Advancements,
// not QuestQueen triggers, so the tiles still complete if the player learned skills before the tiles
// opened.

var SKILL_MILESTONES = [
	{ count: 1, advancement: 'skylore:logged/skill_tree_first' },
	{ count: 10, advancement: 'skylore:logged/skill_tree_ten' }
]
var skillsService = null
try {
	skillsService = Java.loadClass('dev.aof.questqueen.skills.player.SkillsService')
} catch (e) {
	console.warn('[Skylore] skill_tree_progress: Quest Queen Skills not found, disabled: ' + e)
}

function learnedSkillCount(player) {
	try {
		return skillsService.get(player).points().size()
	} catch (e) {
		return 0
	}
}

PlayerEvents.tick(event => {
	const player = event.player
	if (!skillsService || !player || player.tickCount % 100 !== 0) return
	if (typeof global.grantAdvancement !== 'function') return
	var learned = learnedSkillCount(player)
	for (var i = 0; i < SKILL_MILESTONES.length; i++) {
		var milestone = SKILL_MILESTONES[i]
		if (learned >= milestone.count) global.grantAdvancement(player, milestone.advancement)
	}
})

// The 8,000 skill XP of Berry Futures, Realized moved to The Archaic Earth Spirit, the quest before it. A team that had
// claimed only the Spirit by then would get it from neither, so its first member to log in after the move earns it for
// everybody in the team. The skills mod keeps the share of whoever is offline.
var SPIRIT_QUEST = 'skylore:the_crossroads/the_archaic_earth_spirit'
var BERRY_QUEST = 'skylore:the_crossroads/berry_futures_realised'
var SPIRIT_SKILL_XP = 8000
var spiritXp = null
try {
	spiritXp = {
		progress: Java.loadClass('dev.aof.questqueen.progress.ProgressService'),
		teams: Java.loadClass('dev.aof.questqueen.compat.FtbTeamsCompat'),
		rewards: Java.loadClass('dev.aof.questqueen.skills.quest.TeamRewards'),
		grant: Java.loadClass('dev.aof.questqueen.skills.logic.SkillGrant')
	}
} catch (e) {
	console.warn('[Skylore] skill_tree_progress: no skill XP for the Archaic Earth Spirit in older worlds: ' + e)
}

PlayerEvents.loggedIn(event => {
	if (spiritXp === null) return
	const player = event.player
	const server = event.server
	const looked = server.persistentData.getCompound('skylore_spirit_xp')
	if (looked.getBoolean(String(player.uuid))) return
	const book = spiritXp.progress.snapshot(player)
	const owed = book.taskCompleted(SPIRIT_QUEST, 'claimed') && !book.taskCompleted(BERRY_QUEST, 'claimed')
	const team = spiritXp.teams.currentTeam(player.uuid)
	const members = team.isPresent() ? team.get().members() : [player.uuid]
	members.forEach(member => {
		if (looked.getBoolean(String(member))) return
		looked.putBoolean(String(member), true)
		if (owed) spiritXp.rewards.deliver(server, member, spiritXp.grant.xp(SPIRIT_SKILL_XP))
	})
	server.persistentData.put('skylore_spirit_xp', looked)
})

console.info('[Skylore] skill_tree_progress: loaded.')
