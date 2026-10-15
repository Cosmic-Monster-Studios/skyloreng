// Tenebris, the lone predator: the two pieces the origin JSON cannot express on its own.
//
// - Lone Strain: with no other player within LONE_RADIUS blocks, +20% attack damage and
//   Regeneration I (not under open sun, matching Sun-Scorched). Checked every second; the
//   damage bonus is a transient attribute modifier so it never sticks to a save.
// - Spore Siphon: the Tenebris primary ability runs /skylore_siphon (origins execute_command).
//   It hits each hostile within SIPHON_RADIUS for SIPHON_DAMAGE magic damage and heals the
//   caster 2 health per mob hit, up to SIPHON_MAX_HEAL.
//
// The species stage 'tenebris' (origin_stages.js) gates both, so the command does nothing for
// anyone else.

var LONE_RADIUS = 24
var LONE_DAMAGE_BONUS = 0.2
var SIPHON_RADIUS = 6
var SIPHON_DAMAGE = 3
var SIPHON_MAX_HEAL = 10

var TAttributes = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
var TModifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
var TOperation = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
var TResLoc = Java.loadClass('net.minecraft.resources.ResourceLocation')
var LONE_MODIFIER_ID = TResLoc.parse('skylore:tenebris_lone_strain')

function isTenebris(player) {
	try {
		return player.stages && player.stages.has('tenebris')
	} catch (e) {
		return false
	}
}

function isAlone(player) {
	var others = player.level.players
	for (var i = 0; i < others.size(); i++) {
		var other = others.get(i)
		if (other === player || other.isSpectator()) continue
		if (other.distanceToSqr(player) <= LONE_RADIUS * LONE_RADIUS) return false
	}
	return true
}

function inOpenSun(player) {
	try {
		var level = player.level
		return level.isDay() && level.canSeeSky(player.blockPosition()) && !level.isRaining()
	} catch (e) {
		return false
	}
}

function setLoneBonus(player, on) {
	var attr = player.getAttribute(TAttributes.ATTACK_DAMAGE)
	if (!attr) return
	var has = attr.hasModifier(LONE_MODIFIER_ID)
	if (on && !has) {
		attr.addTransientModifier(new TModifier(LONE_MODIFIER_ID, LONE_DAMAGE_BONUS, TOperation.ADD_MULTIPLIED_TOTAL))
	} else if (!on && has) {
		attr.removeModifier(LONE_MODIFIER_ID)
	}
}

PlayerEvents.tick(event => {
	const player = event.player
	if (!player || player.tickCount % 20 !== 0) return
	if (!isTenebris(player)) {
		setLoneBonus(player, false)
		return
	}
	var alone = isAlone(player)
	setLoneBonus(player, alone)
	if (alone && !inOpenSun(player)) {
		player.potionEffects.add('minecraft:regeneration', 50, 0, true, false)
	}
})

ServerEvents.commandRegistry(event => {
	const Commands = event.commands
	event.register(
		Commands.literal('skylore_siphon').executes(function (ctx) {
			var player = ctx.source.player
			if (!player || !isTenebris(player)) return 0
			var box = player.boundingBox.inflate(SIPHON_RADIUS)
			var mobs = player.level.getEntitiesWithin(box)
			var hit = 0
			for (var i = 0; i < mobs.size(); i++) {
				var mob = mobs.get(i)
				if (!mob.isMonster() || !mob.isAlive() || mob.distanceToSqr(player) > SIPHON_RADIUS * SIPHON_RADIUS) continue
				var before = mob.health
				mob.attack(player.damageSources().indirectMagic(player, player), SIPHON_DAMAGE)
				if (mob.health < before || !mob.isAlive()) hit++
			}
			if (hit > 0) player.heal(Math.min(hit * 2, SIPHON_MAX_HEAL))
			player.server.runCommandSilent(
				'execute in ' + player.level.dimension + ' run particle minecraft:spore_blossom_air ' +
					player.x + ' ' + (player.y + 1) + ' ' + player.z + ' ' + SIPHON_RADIUS / 2 + ' 1 ' + SIPHON_RADIUS / 2 + ' 0 120'
			)
			return hit
		})
	)
})

console.info('[Skylore] tenebris_lone_predator: loaded.')
