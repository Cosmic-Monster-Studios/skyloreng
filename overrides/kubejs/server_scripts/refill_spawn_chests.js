// Spawn-island AE2 sky chests often place empty (legacy byte `count` NBT).
// Fill empty sky stone chests near the player once. Uses AE2 InternalInventory.
// Note: Rhino forbids redeclaring let/const each loop iteration — assign only inside loops.

var STARTER_FILLS = [
	[
		{ id: 'minecraft:raw_iron', count: 16 },
		{ id: 'minecraft:raw_copper', count: 16 },
		{ id: 'minecraft:coal', count: 16 },
	],
	[
		{ id: 'create:goggles', count: 1 },
		{ id: 'minecraft:raw_iron', count: 12 },
		{ id: 'minecraft:raw_gold', count: 8 },
		{ id: 'create:raw_zinc', count: 8 },
	],
	[
		{ id: 'minecraft:raw_copper', count: 12 },
		{ id: 'minecraft:raw_iron', count: 8 },
		{ id: 'minecraft:coal', count: 16 },
	],
]

function isSkyChestId(id) {
	if (!id) return false
	var s = String(id)
	return (
		s === 'ae2:sky_stone_chest' ||
		s === 'ae2:smooth_sky_stone_chest' ||
		s === 'ae2:sky_chest' ||
		s.indexOf('sky_stone_chest') >= 0 ||
		s.indexOf('smooth_sky_stone_chest') >= 0
	)
}

function blockIdOf(be) {
	try {
		if (be.block && be.block.id) return String(be.block.id)
	} catch (e) {}
	try {
		if (be.blockState && be.blockState.id) return String(be.blockState.id)
	} catch (e2) {}
	try {
		if (be.getBlockState) return String(be.getBlockState().getBlock().builtInRegistryHolder().key().location())
	} catch (e3) {}
	try {
		if (be.getType) return String(be.getType().builtInRegistryHolder().key().location())
	} catch (e4) {}
	return ''
}

function getAe2Inv(be) {
	if (!be) return null
	try {
		if (be.getInternalInventory) return be.getInternalInventory()
	} catch (e) {}
	try {
		if (be.inventory) return be.inventory
	} catch (e2) {}
	return null
}

function invSize(inv) {
	try {
		if (typeof inv.size === 'function') return inv.size()
		if (typeof inv.size === 'number') return inv.size
		if (typeof inv.slots === 'number') return inv.slots
		if (typeof inv.getSlots === 'function') return inv.getSlots()
	} catch (e) {}
	return 36
}

function invStack(inv, slot) {
	try {
		if (inv.getStackInSlot) return inv.getStackInSlot(slot)
	} catch (e) {}
	return null
}

function invSet(inv, slot, stack) {
	try {
		if (inv.setItemDirect) {
			inv.setItemDirect(slot, stack.item ? stack.item : stack)
			return true
		}
	} catch (e) {}
	try {
		if (inv.setItemDirect) {
			inv.setItemDirect(slot, stack)
			return true
		}
	} catch (e1) {}
	try {
		if (inv.setStackInSlot) {
			inv.setStackInSlot(slot, stack)
			return true
		}
	} catch (e2) {}
	return false
}

function isEmptyInv(inv) {
	if (!inv) return true
	var n = invSize(inv)
	var i
	var stack
	for (i = 0; i < n; i++) {
		stack = invStack(inv, i)
		if (stack && !stack.isEmpty()) return false
	}
	return true
}

function fillInv(be, inv, items) {
	var i
	var ok = false
	var stack
	for (i = 0; i < items.length; i++) {
		stack = Item.of(items[i].id, items[i].count)
		try {
			// Prefer raw ItemStack for AE2 setItemDirect
			if (stack.itemStack) stack = stack.itemStack
		} catch (e) {}
		if (invSet(inv, i, stack)) ok = true
	}
	try {
		be.setChanged()
	} catch (e2) {}
	try {
		if (be.saveChanges) be.saveChanges()
	} catch (e3) {}
	return ok
}

function visitChest(be, state) {
	var id = blockIdOf(be)
	if (!isSkyChestId(id)) return
	state.seen++
	var inv = getAe2Inv(be)
	if (!inv) {
		state.noInv++
		return
	}
	if (!isEmptyInv(inv)) {
		state.skippedFull++
		return
	}
	var items = STARTER_FILLS[state.variant % STARTER_FILLS.length]
	if (fillInv(be, inv, items)) {
		state.filled++
		state.variant++
	}
}

function refillChunk(level, cx, cz, state) {
	var chunk
	try {
		chunk = level.getChunk(cx, cz)
	} catch (e) {
		return
	}
	if (!chunk) return

	var entities = null
	try {
		entities = chunk.getBlockEntities()
	} catch (e) {
		try {
			entities = chunk.blockEntities
		} catch (e2) {
			return
		}
	}
	if (!entities) return

	var collection = entities
	try {
		if (entities.values) collection = entities.values()
	} catch (e3) {}

	try {
		if (collection.forEach) {
			collection.forEach(function (be) {
				visitChest(be, state)
			})
			return
		}
	} catch (e4) {}

	try {
		var iter = collection.iterator()
		while (iter.hasNext()) {
			visitChest(iter.next(), state)
		}
	} catch (e5) {}
}

function refillNearbySkyChests(player) {
	var level = player.level
	if (!level) {
		return { filled: 0, seen: 0, skippedFull: 0, noInv: 0, _log: 'no-level' }
	}
	var origin = player.blockPosition()
	var chunkX = origin.x >> 4
	var chunkZ = origin.z >> 4
	var radiusChunks = 8
	var state = { filled: 0, variant: 0, seen: 0, skippedFull: 0, noInv: 0 }
	var cx
	var cz
	for (cx = chunkX - radiusChunks; cx <= chunkX + radiusChunks; cx++) {
		for (cz = chunkZ - radiusChunks; cz <= chunkZ + radiusChunks; cz++) {
			refillChunk(level, cx, cz, state)
		}
	}
	state._log =
		'seen=' +
		state.seen +
		' filled=' +
		state.filled +
		' full=' +
		state.skippedFull +
		' noInv=' +
		state.noInv
	return state
}

function tryRefill(player, attempt) {
	var result = refillNearbySkyChests(player)
	if (result.filled > 0) {
		player.persistentData.skyloreSpawnChestsFilled = 1
		console.info(
			'[Skylore] refill_spawn_chests: filled ' +
				result.filled +
				' for ' +
				player.username +
				' (attempt ' +
				attempt +
				', ' +
				result._log +
				')',
		)
		return true
	}
	console.info(
		'[Skylore] refill_spawn_chests: no fill for ' +
			player.username +
			' (attempt ' +
			attempt +
			', ' +
			result._log +
			')',
	)
	return false
}

PlayerEvents.loggedIn(function (event) {
	var player = event.player
	if (!player || player.persistentData.skyloreSpawnChestsFilled) return
	var server = event.server
	server.scheduleInTicks(40, function () {
		if (player.persistentData.skyloreSpawnChestsFilled) return
		try {
			if (tryRefill(player, 1)) return
		} catch (err) {
			console.warn('[Skylore] refill_spawn_chests failed: ' + err)
		}
		server.scheduleInTicks(80, function () {
			if (player.persistentData.skyloreSpawnChestsFilled) return
			try {
				if (tryRefill(player, 2)) return
			} catch (err2) {
				console.warn('[Skylore] refill_spawn_chests failed: ' + err2)
			}
			server.scheduleInTicks(120, function () {
				if (player.persistentData.skyloreSpawnChestsFilled) return
				try {
					tryRefill(player, 3)
				} catch (err3) {
					console.warn('[Skylore] refill_spawn_chests failed: ' + err3)
				}
			})
		})
	})
})

// Manual force: /skylorefillchests
ServerEvents.commandRegistry(function (event) {
	var Commands = Java.loadClass('net.minecraft.commands.Commands')
	event.register(
		Commands.literal('skylorefillchests').executes(function (ctx) {
			var player = ctx.source.player
			if (!player) return 0
			player.persistentData.skyloreSpawnChestsFilled = 0
			var result = refillNearbySkyChests(player)
			if (result.filled > 0) {
				player.persistentData.skyloreSpawnChestsFilled = 1
				player.tell(Text.green('Filled ' + result.filled + ' empty Sky Stone chest(s).'))
			} else {
				player.tell(Text.yellow('No empty AE2 sky chests found nearby. (' + result._log + ')'))
			}
			return result.filled
		}),
	)
})
