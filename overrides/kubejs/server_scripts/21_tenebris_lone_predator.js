// Tenebris, the lone predator: the two pieces the origin JSON cannot express on its own.
//
// - Lone Strain: with no other player within LONE_RADIUS blocks, +20% attack damage and
//   Regeneration I (not under open sun, matching Sun-Scorched). Checked every second; the
//   damage bonus is a transient attribute modifier so it never sticks to a save.
// - Spore Siphon: the Tenebris primary ability runs /skylore_siphon (origins execute_command).
//   It hits each hostile within the siphon radius (6) for SIPHON_DAMAGE magic damage and heals
//   the caster 2 health per mob hit, up to the heal cap (10).
//
// Species armor (skylore_origins_screen 1.2.0+): a worn Tenebris set changes some of these
// numbers. tenebrisTuning(player) reads the set from WornSet.activeSetId(player) and returns its
// row; with no set, another species' set, or the mod absent, it returns TENEBRIS_DEFAULT, which is
// exactly the behavior before armor existed. The armor's kill heal and siphon cooldown are not
// here: they are variants in tenebris_lone_strain.json and tenebris_spore_siphon.json.
//
// The species stage 'tenebris' (origin_stages.js) gates both, and /skylore_siphon needs
// permission level 2, which the power's origins:execute_command has (Apoli's
// executeCommand.permissionLevel, default 2) and an ordinary player typing it does not.

var LONE_RADIUS = 24
var SIPHON_DAMAGE = 3

// bonus: Lone Strain damage bonus. radius, healCap: Spore Siphon.
// guard: ticks of Resistance V after a siphon (0 = none).
// Inkcap Shroud only shortens the siphon cooldown (JSON), so it uses the default row.
var TENEBRIS_DEFAULT = { bonus: 0.2, radius: 6, healCap: 10, guard: 0 }
var TENEBRIS_TUNING = {
	'tenebris/hollow_mantle': { bonus: 0.3, radius: 6, healCap: 10, guard: 0 },
	'tenebris/eclipse_carapace': { bonus: 0.3, radius: 6, healCap: 10, guard: 0 },
	'tenebris/lone_strain_regalia': { bonus: 0.3, radius: 8, healCap: 14, guard: 40 },
}

var TAttributes = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
var TModifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
var TOperation = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
var TResLoc = Java.loadClass('net.minecraft.resources.ResourceLocation')
var LONE_MODIFIER_ID = TResLoc.parse('skylore:tenebris_lone_strain')

var TWornSet = null
try {
	TWornSet = Java.loadClass('com.skylore.originsscreen.armor.WornSet')
} catch (e) {
	TWornSet = null
	console.warn('[Skylore] tenebris_lone_predator: WornSet not found, armor tuning off: ' + e)
}

function tenebrisTuning(player) {
	if (!TWornSet) return TENEBRIS_DEFAULT
	try {
		var row = TENEBRIS_TUNING[String(TWornSet.activeSetId(player))]
		return row ? row : TENEBRIS_DEFAULT
	} catch (e) {
		return TENEBRIS_DEFAULT
	}
}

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

function setLoneBonus(player, on, bonus) {
	var attr = player.getAttribute(TAttributes.ATTACK_DAMAGE)
	if (!attr) return
	var current = attr.getModifier(LONE_MODIFIER_ID)
	if (current && (!on || Number(current.amount()) !== bonus)) {
		// By its full name: there are two removeModifier methods, and KubeJS refuses to choose between them.
		attr['removeModifier(net.minecraft.resources.ResourceLocation)'](LONE_MODIFIER_ID)
		current = null
	}
	if (on && !current) {
		attr.addTransientModifier(new TModifier(LONE_MODIFIER_ID, bonus, TOperation.ADD_MULTIPLIED_TOTAL))
	}
}

PlayerEvents.tick(event => {
	const player = event.player
	if (!player || player.tickCount % 20 !== 0) return
	if (!isTenebris(player)) {
		setLoneBonus(player, false, 0)
		return
	}
	var alone = isAlone(player)
	setLoneBonus(player, alone, tenebrisTuning(player).bonus)
	if (alone && !inOpenSun(player)) {
		player.potionEffects.add('minecraft:regeneration', 50, 0, true, false)
	}
})

ServerEvents.commandRegistry(event => {
	const Commands = event.commands
	event.register(
		Commands.literal('skylore_siphon')
			.requires(function (source) {
				return source.hasPermission(2)
			})
			.executes(function (ctx) {
				var player = ctx.source.player
				if (!player || !isTenebris(player)) return 0
				var tuning = tenebrisTuning(player)
				var radius = tuning.radius
				var box = player.boundingBox.inflate(radius)
				var mobs = player.level.getEntitiesWithin(box)
				var hit = 0
				for (var i = 0; i < mobs.size(); i++) {
					var mob = mobs.get(i)
					if (!mob.isMonster() || !mob.isAlive() || mob.distanceToSqr(player) > radius * radius) continue
					var before = mob.health
					mob.attack(player.damageSources().indirectMagic(player, player), SIPHON_DAMAGE)
					if (mob.health < before || !mob.isAlive()) hit++
				}
				if (hit > 0) player.heal(Math.min(hit * 2, tuning.healCap))
				if (tuning.guard > 0) player.potionEffects.add('minecraft:resistance', tuning.guard, 4, false, true)
				player.server.runCommandSilent(
					'execute in ' + player.level.dimension + ' run particle minecraft:spore_blossom_air ' +
						player.x + ' ' + (player.y + 1) + ' ' + player.z + ' ' + radius / 2 + ' 1 ' + radius / 2 + ' 0 120'
				)
				return hit
			})
	)
})

console.info('[Skylore] tenebris_lone_predator: loaded.')
