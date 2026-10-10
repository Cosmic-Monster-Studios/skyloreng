// Temporary Admin radial via EZ Actions API (client-only).
// Trigger: Settings -> Admin -> Admin Wheel (COMMAND skylore_admin_radial)

const Commands = Java.loadClass('net.minecraft.commands.Commands')

const ADMIN_RADIAL_JSON = JSON.stringify([
	{
		id: 'tmp_back',
		title: 'Back',
		icon: 'minecraft:arrow',
		action: { type: 'COMMAND', command: 'skylore_radial_back skylore_admin', delayTicks: 0, cycleCommands: false }
	},
	{
		id: 'tmp_creative',
		title: 'Creative',
		icon: 'minecraft:grass_block',
		action: { type: 'COMMAND', command: 'gamemode creative', delayTicks: 0, cycleCommands: false }
	},
	{
		id: 'tmp_survival',
		title: 'Survival',
		icon: 'minecraft:iron_sword',
		action: { type: 'COMMAND', command: 'gamemode survival', delayTicks: 0, cycleCommands: false }
	},
	{
		id: 'tmp_flight_5',
		title: 'Flight x5',
		icon: 'minecraft:feather',
		action: { type: 'COMMAND', command: 'scale set pehkui:flight 5 @s', delayTicks: 0, cycleCommands: false }
	},
	{
		id: 'tmp_flight_20',
		title: 'Flight x20',
		icon: 'minecraft:elytra',
		action: { type: 'COMMAND', command: 'scale set pehkui:flight 20 @s', delayTicks: 0, cycleCommands: false }
	},
	{
		id: 'tmp_flight_reset',
		title: 'Flight Reset',
		icon: 'minecraft:barrier',
		action: { type: 'COMMAND', command: 'scale reset pehkui:flight @s', delayTicks: 0, cycleCommands: false }
	},
	{
		id: 'tmp_heal',
		title: 'Clear Effects',
		icon: 'minecraft:milk_bucket',
		action: { type: 'COMMAND', command: 'effect clear @s', delayTicks: 0, cycleCommands: false }
	},
	{
		id: 'tmp_day',
		title: 'Day',
		icon: 'minecraft:sunflower',
		action: { type: 'COMMAND', command: 'time set day', delayTicks: 0, cycleCommands: false }
	},
	{
		id: 'tmp_clear_weather',
		title: 'Clear Weather',
		icon: 'minecraft:water_bucket',
		action: { type: 'COMMAND', command: 'weather clear', delayTicks: 0, cycleCommands: false }
	}
])

function openAdminRadial() {
	try {
		// var, not const: nested-block consts are unreliable in this KubeJS/Rhino build - a const a
		// nested function closes over throws "redeclaration of var X" on the first pass. Inside
		// try, `const EzActions` survived the first use of the R menu and failed on the next.
		// Repro: tools/lint-kubejs-rhino.mjs
		var EzActions = Java.loadClass('org.z2six.ezactions.api.EzActions')
		var ok = EzActions.get().editorOps().openTemporaryRadial(ADMIN_RADIAL_JSON, null)
		if (!ok) {
			console.warn('[Skylore] openTemporaryRadial returned false')
		}
		return ok ? 1 : 0
	} catch (e) {
		console.error('[Skylore] Admin radial failed: ' + e)
		return 0
	}
}

function registerClientCommand(event) {
	event.getDispatcher().register(
		Commands.literal('skylore_admin_radial').executes(ctx => openAdminRadial())
	)
	console.info('[Skylore] Registered /skylore_admin_radial (EZ Actions temporary radial)')
}

try {
	NativeEvents.onEvent('net.neoforged.neoforge.client.event.RegisterClientCommandsEvent', registerClientCommand)
} catch (e) {
	console.warn('[Skylore] RegisterClientCommandsEvent bind failed: ' + e)
}
