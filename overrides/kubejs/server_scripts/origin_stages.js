// Origin pick -> ProgressiveStages species flag + advancement. One sync path.

const ORIGIN_SYNC = {
	'skylore:fortis': {
		stage: 'fortis',
		advancement: 'skylore:origins/fortis',
		greeting: Text.gold('The Four Pillars still fit in your chest. Passion. Diversity. Exploration. Fellowship. Atmos will try to edit that. Do not let it.')
	},
	'skylore:enoki': {
		stage: 'enoki',
		advancement: 'skylore:origins/enoki',
		greeting: Text.green('The spores settle. You are a we, not a me. Cook. Share. Do not start fights you cannot finish. Fire is not a spice.')
	},
	'skylore:teknari': {
		stage: 'teknari',
		advancement: 'skylore:origins/teknari',
		greeting: Text.aqua('Chrome sings. The hedge is not here. The stock ticker is not here. You are. Invent something anyway. For the Good of all Teknari, of course.')
	},
	'skylore:beryl': {
		stage: 'beryl',
		advancement: 'skylore:origins/beryl',
		greeting: Text.lightPurple('The missionaries called this Eden. The instruments called it nothing. You can hear the Earth Spirit anyway. That is either holiness or an infection. Test both.')
	},
	'skylore:automaton': {
		stage: 'automaton',
		advancement: 'skylore:origins/automaton',
		greeting: Text.gray('Boredom almost killed your people. Mortality was the hobby you picked instead. Charge is finite. That is the joke. Water is not funny.')
	},
	'skylore:tenebris': {
		stage: 'tenebris',
		advancement: 'skylore:origins/tenebris',
		greeting: Text.darkPurple('You were the spore that won by refusing to share. Primary ability: unbecoming. Light will try to argue. You do not have to listen.')
	},
	'skylore:laevis': {
		stage: 'laevis',
		advancement: 'skylore:origins/laevis',
		greeting: Text.yellow('The corporation is a rumor behind you. The berries are not. Sunlight makes you large. Night makes you a secret. Ask who wrote that recipe.')
	}
}

const SPECIES_STAGES = Object.keys(ORIGIN_SYNC).map(id => ORIGIN_SYNC[id].stage)
const ORIGIN_LAYER = 'origins:origin'

function parseId(ns, path) {
	try {
		// var, not const: nested-block consts are unreliable here. See lint-kubejs-rhino.mjs.
		var ResourceLocation = Java.loadClass('net.minecraft.resources.ResourceLocation')
		if (ResourceLocation.parse) return ResourceLocation.parse(ns + ':' + path)
		return new ResourceLocation(ns, path)
	} catch (e) {
		return null
	}
}

function originFromApi(player) {
	const tries = [
		() => {
			const OriginComponent = Java.loadClass('io.github.apace100.origins.component.OriginComponent')
			const OriginLayers = Java.loadClass('io.github.apace100.origins.registry.OriginLayers')
			const component = OriginComponent.KEY.get(player)
			const layer = OriginLayers.getLayer(ORIGIN_LAYER)
			const origin = component.getOrigin(layer)
			return origin ? String(origin.getIdentifier()) : null
		},
		() => {
			const OriginLayers = Java.loadClass('io.github.apace100.origins.origin.OriginLayers')
			const ModComponents = Java.loadClass('io.github.apace100.origins.registry.ModComponents')
			const layer = OriginLayers.getLayer(parseId('origins', 'origin'))
			const component = ModComponents.ORIGIN.get(player)
			const origin = component.getOrigin(layer)
			return origin ? String(origin.getIdentifier()) : null
		}
	]
	for (let i = 0; i < tries.length; i++) {
		try {
			var id = tries[i]()
			if (id) return id
		} catch (e) {}
	}
	return null
}

function originFromNbt(player) {
	let nbtStr = ''
	try {
		nbtStr = String(player.nbt)
	} catch (e) {
		return null
	}
	for (const id of Object.keys(ORIGIN_SYNC)) {
		if (nbtStr.indexOf(id) !== -1) return id
	}
	return null
}

function detectOrigin(player) {
	return originFromApi(player) || originFromNbt(player)
}

function giveStarterBook(player) {
	if (player.persistentData.skylorePrimer) return
	player.persistentData.skylorePrimer = 1
	try {
		player.give(Item.of('patchouli:guide_book', { 'patchouli:book': 'skylore:academy_primer' }))
	} catch (e) {
		try {
			player.give(Item.of('patchouli:guide_book', '{patchouli:book:"skylore:academy_primer"}'))
		} catch (e2) {}
	}
}

function syncSpecies(player, announce) {
	const originId = detectOrigin(player)
	if (!originId || !ORIGIN_SYNC[originId] || !player.stages) return originId

	const spec = ORIGIN_SYNC[originId]
	for (let i = 0; i < SPECIES_STAGES.length; i++) {
		// var, not const. Nested-block consts are unreliable in this Rhino build: a const that a
		// nested function closes over throws "redeclaration of var X" on the first pass, and the
		// failure is silent from KubeJS's side. As a const this aborted syncSpecies mid-loop, so a
		// player kept every previous species' stages and the greeting below never ran.
		// Repro and write-up: tools/lint-kubejs-rhino.mjs
		var stage = SPECIES_STAGES[i]
		if (stage === spec.stage) {
			if (!player.stages.has(stage)) player.stages.add(stage)
		} else if (player.stages.has(stage)) {
			player.stages.remove(stage)
		}
	}
	if (typeof global.grantAdvancement === 'function') {
		global.grantAdvancement(player, spec.advancement)
	}

	if (announce) {
		var last = player.persistentData.skyloreOriginId
		if (last !== originId) {
			player.persistentData.skyloreOriginId = originId
			player.tell(spec.greeting)
		}
	}
	return originId
}

if (typeof OriginsEvents !== 'undefined') {
	OriginsEvents.originChosen(event => {
		syncSpecies(event.entity || event.player, true)
	})
}

PlayerEvents.loggedIn(event => {
	const player = event.player
	if (player.stages && !player.stages.has('survivor_tier_1')) {
		player.stages.add('survivor_tier_1')
	}
	syncSpecies(player, true)
	giveStarterBook(player)
})

PlayerEvents.tick(event => {
	if (event.player.tickCount % 100 !== 0) return
	if (event.player.level.isClientSide()) return
	syncSpecies(event.player, true)
})

ServerEvents.commandRegistry(event => {
	const Commands = event.commands
	event.register(
		Commands.literal('skylorestages').executes(ctx => {
			const player = ctx.source.player
			if (!player) return 0
			syncSpecies(player, false)
			player.tell(Text.gold('=== Atmos field stages ==='))
			try {
				if (player.stages.getAll().isEmpty()) {
					player.tell(Text.gray('No stages yet. Wake up. Choose a people. Survive the first night.'))
				} else {
					player.stages.getAll().forEach(st => player.tell(Text.aqua(' -> ' + st)))
				}
			} catch (e) {
				player.tell(Text.gray('ProgressiveStages API not ready: ' + e))
			}
			player.tell(Text.gray(`Origin: ${detectOrigin(player) || 'unselected'}`))
			return 1
		})
	)
})

console.info('[Skylore] origin_stages: ProgressiveStages species sync')
