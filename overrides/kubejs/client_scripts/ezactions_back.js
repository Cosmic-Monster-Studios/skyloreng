// AR Menu Back slices (client-only).
// scripts/ezactions-back-buttons.mjs puts a Back slice first in every submenu; it runs
// /skylore_radial_back [bundle id], which reopens the AR Menu at that bundle (no id: the top).
// The radial closes before a COMMAND action runs, so reopening here is safe.

const BackCommands = Java.loadClass('net.minecraft.commands.Commands')
const BackStringArgument = Java.loadClass('com.mojang.brigadier.arguments.StringArgumentType')

function skyloreRadialBack(bundleId) {
	try {
		// var, not const: see ezactions_admin_radial.js (Rhino nested-const bug).
		var EzActions = Java.loadClass('org.z2six.ezactions.api.EzActions')
		if (bundleId) {
			EzActions.get().editorOps().openRadialAtBundle(bundleId)
		} else {
			EzActions.get().editorOps().openRadial()
		}
		return 1
	} catch (e) {
		console.error('[Skylore] AR Menu back failed: ' + e)
		return 0
	}
}

try {
	NativeEvents.onEvent('net.neoforged.neoforge.client.event.RegisterClientCommandsEvent', event => {
		event.getDispatcher().register(
			BackCommands.literal('skylore_radial_back')
				.executes(ctx => skyloreRadialBack(null))
				.then(BackCommands.argument('bundle', BackStringArgument.word())
					.executes(ctx => skyloreRadialBack(BackStringArgument.getString(ctx, 'bundle'))))
		)
		console.info('[Skylore] Registered /skylore_radial_back (AR Menu Back slices)')
	})
} catch (e) {
	console.warn('[Skylore] RegisterClientCommandsEvent bind failed: ' + e)
}
