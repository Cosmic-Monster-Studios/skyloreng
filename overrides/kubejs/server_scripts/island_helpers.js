// Shared Skylore Islands helpers for RTP and per-player spawn islands.
// 1.21.1: class names stay com.skylore.islands.* until the Islands Neo jar lands.
// All lookups are try/catch — RTP falls back to vanilla sky probes if the jar is absent.

function skyloreConfig() {
	try {
		return Java.loadClass('com.skylore.islands.config.SkyloreConfig')
	} catch (e) {
		return null
	}
}

function skyloreDensity() {
	try {
		return Java.loadClass('com.skylore.islands.worldgen.density.CellularIslandDensityFunction')
	} catch (e) {
		return null
	}
}

function cellSizeOf(config) {
	if (!config) return 384
	try {
		return Number(config.cellSize())
	} catch (e) {
		try {
			return Number(config.SERVER.cellSize.get())
		} catch (e2) {
			return 384
		}
	}
}

function blockId(block) {
	if (!block) return 'minecraft:air'
	try {
		return String(block.id)
	} catch (e) {
		return 'minecraft:air'
	}
}

function dimensionKey(level) {
	try {
		return String(level.dimension)
	} catch (e) {
		return 'minecraft:overworld'
	}
}

function isSkyloreIslandDimension(level) {
	var dim = dimensionKey(level)
	return dim.indexOf('overworld') !== -1 || dim.indexOf('the_nether') !== -1
}

function bindIslandLayout(level) {
	var density = skyloreDensity()
	if (!density) return
	var dim = dimensionKey(level)
	try {
		if (level.minecraftLevel) {
			density.bindFromLevel(level.minecraftLevel)
			return
		}
	} catch (e) {}
	try {
		if (dim.indexOf('the_nether') !== -1) {
			density.setLayoutSalt(density.NETHER_SALT)
		} else {
			density.setLayoutSalt(density.OVERWORLD_SALT)
		}
	} catch (e2) {}
}

function defaultRtpGuessY(level) {
	var dim = dimensionKey(level)
	if (dim.indexOf('the_nether') !== -1) return 80
	if (dim.indexOf('the_end') !== -1) return 60
	if (dim.indexOf('overworld') !== -1) return 140
	return 120
}

function isSolidFloor(block) {
	var id = blockId(block)
	if (id === 'minecraft:air' || id === 'minecraft:cave_air' || id === 'minecraft:void_air') return false
	if (id.indexOf('water') !== -1 || id.indexOf('lava') !== -1) return false
	if (id.indexOf('leaves') !== -1) return false
	return true
}

function isOpen(block) {
	var id = blockId(block)
	return id === 'minecraft:air' || id === 'minecraft:cave_air' || id === 'minecraft:void_air'
}

function standOnColumn(level, x, z, guessY) {
	var y = Math.min(320, Math.floor(guessY) + 40)
	var bottom = Math.max(-16, Math.floor(guessY) - 80)
	var feet
	var below
	var head
	while (y > bottom) {
		feet = level.getBlock(x, y, z)
		below = level.getBlock(x, y - 1, z)
		head = level.getBlock(x, y + 1, z)
		if (isSolidFloor(below) && isOpen(feet) && isOpen(head)) {
			return y
		}
		y = y - 1
	}
	return null
}

function nearestIsland(density, x, z) {
	try {
		return density.findNearestIsland(x | 0, z | 0, 2, 40)
	} catch (e) {
		try {
			return density['findNearestIsland(int,int,int,int)'](x | 0, z | 0, 2, 40)
		} catch (e2) {
			return null
		}
	}
}

function layoutForCell(config, density, cx, cz) {
	try {
		return density.layoutForCell(
			cx | 0,
			cz | 0,
			cellSizeOf(config),
			Number(config.minIslandAltitude()),
			Number(config.maxIslandAltitude()),
			Number(config.minIslandRadius()),
			Number(config.maxIslandRadius())
		)
	} catch (e) {
		try {
			return density['layoutForCell(int,int,int,int,int,int)'](
				cx | 0,
				cz | 0,
				cellSizeOf(config),
				Number(config.minIslandAltitude()),
				Number(config.maxIslandAltitude()),
				Number(config.minIslandRadius()),
				Number(config.maxIslandRadius())
			)
		} catch (e2) {
			return null
		}
	}
}

function islandFromLayout(layout) {
	if (!layout) return null
	try {
		return {
			cx: Number(layout.centerX),
			cz: Number(layout.centerZ),
			y: Number(layout.altitude),
			radius: Number(layout.baseRadius)
		}
	} catch (e) {
		return null
	}
}

function ringCells(ring) {
	var cells = []
	var x
	var z
	if (ring === 0) {
		return [{ cellX: 1, cellZ: 0 }]
	}
	x = -ring
	while (x <= ring) {
		cells.push({ cellX: x, cellZ: -ring })
		cells.push({ cellX: x, cellZ: ring })
		x = x + 1
	}
	z = -ring + 1
	while (z < ring) {
		cells.push({ cellX: -ring, cellZ: z })
		cells.push({ cellX: ring, cellZ: z })
		z = z + 1
	}
	var out = []
	var i = 0
	while (i < cells.length) {
		if (!(cells[i].cellX === 0 && cells[i].cellZ === 0)) {
			out.push(cells[i])
		}
		i = i + 1
	}
	return out
}

function cellAtSpawnIndex(index) {
	var ring = 0
	var count = 0
	var cells
	var idx
	while (ring < 64) {
		cells = ringCells(ring)
		if (index < count + cells.length) {
			idx = index - count
			return cells[idx]
		}
		count = count + cells.length
		ring = ring + 1
	}
	return { cellX: 1, cellZ: 0 }
}
