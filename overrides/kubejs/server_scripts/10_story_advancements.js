// StageLock -> story advancement mirror.
//
// All grants go through global.grantAdvancement (startup_scripts/skylore_globals.js), which is
// what makes the 100-tick cadence below safe: it records each grant per player and returns early
// afterwards.

const STORY_STAGE_MIRROR = {
	camp_established: 'skylore:story/camp_established',
	aircraft_parts: 'skylore:story/academy_clearance',
	academy_clearance: 'skylore:story/academy_clearance',
	survivor_5: 'skylore:story/survivor_5',
	meta_steam_age: 'skylore:story/act_ii_industry',
	hydroponics_automation: 'skylore:story/act_iii_magic',
	spellbooks_ink: 'skylore:story/act_iii_magic',
	ae2_network_core: 'skylore:story/act_iv_network',
	refined_storage_network: 'skylore:story/act_iv_network',
	atmos_truth: 'skylore:story/atmos_truth',
	path_spirit: 'skylore:path/spirit',
	path_calyx: 'skylore:path/calyx',
	met_anthon: 'skylore:npc/met_anthon',
	met_noven: 'skylore:npc/met_noven',
	met_john: 'skylore:npc/met_john',
	met_viridis: 'skylore:npc/met_viridis',
	met_amanita: 'skylore:npc/met_amanita'
}

function mirrorHeldStages(player) {
	if (!player.stages || typeof global.grantAdvancement !== 'function') return
	const names = Object.keys(STORY_STAGE_MIRROR)
	for (let i = 0; i < names.length; i++) {
		// var, not const: nested-block consts are unreliable in this KubeJS/Rhino build. See the
		// repro table in tools/lint-kubejs-rhino.mjs. Nothing here closes over the binding, so this
		// one may well have worked - it is var to keep the whole pack on one rule.
		var stageName = names[i]
		if (player.stages.has(stageName)) {
			global.grantAdvancement(player, STORY_STAGE_MIRROR[stageName])
		}
	}
}

function syncSurvivorFive(player) {
	if (!player || player.experienceLevel < 5) return
	if (typeof global.grantAdvancement === 'function') {
		global.grantAdvancement(player, 'skylore:story/survivor_5')
	}
}

PlayerEvents.tick(event => {
	const player = event.player
	if (!player || player.tickCount % 100 !== 0) return
	syncSurvivorFive(player)
	mirrorHeldStages(player)
})

console.info('[Skylore] story_advancements: StageLock mirror loaded.')
