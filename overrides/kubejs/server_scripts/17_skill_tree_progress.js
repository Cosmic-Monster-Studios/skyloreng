// Passive Skill Tree -> quest book.
//
// PST ships no advancements or events for learning a skill, so this reads the player's learned
// skills (PlayerSkillsProvider attachment) and grants silent advancements the Crash Landing tiles
// "Spend a Skill Point" and "Specialist" ask for. Advancements, not QuestQueen triggers, so the
// tiles still complete if the player learned skills before the tiles opened.

var SKILL_MILESTONES = [
	{ count: 1, advancement: 'skylore:logged/skill_tree_first' },
	{ count: 10, advancement: 'skylore:logged/skill_tree_ten' }
]
var skillTreeProvider = null
try {
	skillTreeProvider = Java.loadClass('daripher.skilltree.capability.skill.PlayerSkillsProvider')
} catch (e) {
	console.warn('[Skylore] skill_tree_progress: Passive Skill Tree not found, disabled: ' + e)
}

function learnedSkillCount(player) {
	try {
		return skillTreeProvider.get(player).getPlayerSkills().size()
	} catch (e) {
		return 0
	}
}

PlayerEvents.tick(event => {
	const player = event.player
	if (!skillTreeProvider || !player || player.tickCount % 100 !== 0) return
	if (typeof global.grantAdvancement !== 'function') return
	var learned = learnedSkillCount(player)
	for (var i = 0; i < SKILL_MILESTONES.length; i++) {
		var milestone = SKILL_MILESTONES[i]
		if (learned >= milestone.count) global.grantAdvancement(player, milestone.advancement)
	}
})

console.info('[Skylore] skill_tree_progress: loaded.')
