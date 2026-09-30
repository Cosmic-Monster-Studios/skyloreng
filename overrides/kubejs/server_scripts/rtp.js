// Island-aware RTP. Rhino treats const-in-loop as var, so loop locals are assigned, not redeclared.

var RTP_COOLDOWN_TICKS = 1200
var RTP_MIN_CELLS = 2
var RTP_MAX_CELLS = 10
var RTP_ATTEMPTS = 24
var rtpCooldown = {}

function rtpNow(level) {
	try {
		return Number(level.gameTime)
	} catch (e) {
		return 0
	}
}

function pickIsland(player) {
	var config = skyloreConfig()
	var density = skyloreDensity()
	if (!config || !density) return null
	var px = Math.floor(player.x)
	var pz = Math.floor(player.z)
	var cellSize = cellSizeOf(config)
	var i = 0
	var ring
	var ang
	var tx
	var tz
	var island
	var cx
	var cz
	var alt
	var rad
	var dx
	var dz
	var spin
	var rim
	while (i < RTP_ATTEMPTS) {
		ring = RTP_MIN_CELLS + Math.floor(Math.random() * (RTP_MAX_CELLS - RTP_MIN_CELLS + 1))
		ang = Math.random() * 6.283185307179586
		tx = Math.floor(px + Math.cos(ang) * ring * cellSize)
		tz = Math.floor(pz + Math.sin(ang) * ring * cellSize)
		island = nearestIsland(density, tx, tz)
		i = i + 1
		if (!island) continue
		try {
			cx = Number(island.centerX)
			cz = Number(island.centerZ)
			alt = Number(island.altitude)
			rad = Number(island.baseRadius)
		} catch (e) {
			continue
		}
		dx = cx - px
		dz = cz - pz
		if (dx * dx + dz * dz < cellSize * cellSize) continue
		spin = Math.random() * 6.283185307179586
		rim = Math.max(12, rad * 0.38)
		return {
			x: Math.floor(cx + Math.cos(spin) * rim),
			z: Math.floor(cz + Math.sin(spin) * rim),
			y: alt
		}
	}
	return null
}

function findRtp(player) {
	var level = player.level
	bindIslandLayout(level)
	var useIslands = isSkyloreIslandDimension(level)
	var guessY = defaultRtpGuessY(level)
	var guesses = []
	if (useIslands) {
		var first = pickIsland(player)
		if (first) guesses.push(first)
	}
	var px = Math.floor(player.x)
	var pz = Math.floor(player.z)
	var i = 0
	var dist
	var ang
	while (i < 10) {
		dist = 900 + Math.random() * 3500
		ang = Math.random() * 6.283185307179586
		guesses.push({
			x: Math.floor(px + Math.cos(ang) * dist),
			z: Math.floor(pz + Math.sin(ang) * dist),
			y: guessY
		})
		i = i + 1
	}
	var g = 0
	var t
	var y
	var n
	var ox
	var oz
	var y2
	while (g < guesses.length) {
		t = guesses[g]
		g = g + 1
		y = standOnColumn(level, t.x, t.z, t.y)
		if (y !== null) {
			return { x: t.x + 0.5, y: y, z: t.z + 0.5 }
		}
		n = 0
		while (n < 5) {
			ox = t.x + Math.floor(Math.random() * 25) - 12
			oz = t.z + Math.floor(Math.random() * 25) - 12
			y2 = standOnColumn(level, ox, oz, t.y)
			n = n + 1
			if (y2 !== null) {
				return { x: ox + 0.5, y: y2, z: oz + 0.5 }
			}
		}
	}
	return null
}

function runRtp(player) {
	try {
		var worldKey = String(player.level.dimension)
		var playerKey = String(player.username || player.name)
		var cooldownKey = playerKey + '@' + worldKey
		var tickNow = rtpNow(player.level)
		var lastTick = rtpCooldown[cooldownKey] || 0
		if (tickNow - lastTick < RTP_COOLDOWN_TICKS && tickNow > 0) {
			var waitSec = Math.ceil((RTP_COOLDOWN_TICKS - (tickNow - lastTick)) / 20)
			player.tell(Text.gray('The farm is restocking that plot. Wait ' + waitSec + 's.'))
			return 0
		}
		player.tell(Text.aqua('Looking for an island that is not a rumor...'))
		var dest = findRtp(player)
		if (!dest) {
			player.tell(Text.red('Every probe hit empty sky. Try again. The warehouse is being coy.'))
			return 0
		}
		rtpCooldown[cooldownKey] = tickNow
		player.teleportTo(dest.x, dest.y, dest.z)
		player.tell(Text.gold('Land. ' + Math.floor(dest.x) + ', ' + Math.floor(dest.y) + ', ' + Math.floor(dest.z)))
		return 1
	} catch (err) {
		player.tell(Text.red('RTP failed: ' + err))
		console.error('[Skylore RTP] ' + err)
		return 0
	}
}

ServerEvents.commandRegistry(event => {
	var Commands = event.commands
	event.register(
		Commands.literal('rtp').executes(function (ctx) {
			var player = ctx.source.player
			if (!player) return 0
			return runRtp(player)
		})
	)
	event.register(
		Commands.literal('wild').executes(function (ctx) {
			var player = ctx.source.player
			if (!player) return 0
			return runRtp(player)
		})
	)
})
