// Cyberware: Reforged cyber mobs, toned down.
//
// The mod hardcodes their stats (no config for health or damage), and they spawn with real
// cyberware on top. Its config only sets how often vanilla mobs convert, which lives in
// config/cyber_ware_port-common.toml. Here, each cyber mob's base stats are reset once, the
// first time it joins the world; a persistentData flag keeps a reloaded mob from being
// re-applied or healed.
//
// Mod defaults, for reference: cyber zombie 30 hp / 6 dmg / 0.35 speed / 2 armor;
// cyber skeleton 25 hp / 0.30 speed; cyber creeper 20 hp / 0.30 speed;
// cyber wither skeleton 50 hp / 8 dmg / 0.30 speed.

var CYBER_STATS = {
	'cyber_ware_port:cyber_zombie': { health: 22, damage: 4, speed: 0.27, armor: 0 },
	'cyber_ware_port:cyber_skeleton': { health: 20, speed: 0.26 },
	'cyber_ware_port:cyber_creeper': { health: 20, speed: 0.25 },
	'cyber_ware_port:cyber_wither_skeleton': { health: 36, damage: 6, speed: 0.27 }
}

var AttributesClass = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')

function setBase(entity, holder, value) {
	try {
		var inst = entity.getAttribute(holder)
		if (inst) inst.setBaseValue(value)
	} catch (e) {
		console.warn('[Skylore] cyber_mob_balance: attribute failed: ' + e)
	}
}

EntityEvents.spawned(event => {
	const entity = event.entity
	if (!entity) return
	var stats = CYBER_STATS[String(entity.type)]
	if (!stats) return
	if (entity.persistentData.getBoolean('skylore_cyber_balanced')) return
	if (stats.health !== undefined) {
		setBase(entity, AttributesClass.MAX_HEALTH, stats.health)
		entity.setHealth(stats.health)
	}
	if (stats.damage !== undefined) setBase(entity, AttributesClass.ATTACK_DAMAGE, stats.damage)
	if (stats.speed !== undefined) setBase(entity, AttributesClass.MOVEMENT_SPEED, stats.speed)
	if (stats.armor !== undefined) setBase(entity, AttributesClass.ARMOR, stats.armor)
	entity.persistentData.putBoolean('skylore_cyber_balanced', true)
})

console.info('[Skylore] cyber_mob_balance: loaded.')
