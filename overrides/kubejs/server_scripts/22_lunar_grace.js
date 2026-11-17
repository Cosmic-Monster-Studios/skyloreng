// Keep the first LUNAR_GRACE_DAYS Overworld days free of Enhanced Celestials 2 lunar events.
// ECS2's spacing rules only count from the last event, so a new world can roll one on night 0.
// Removals are saved in the world's forecast, so cleared days stay clear after a reload.

var LUNAR_GRACE_DAYS = 20
var lunarGraceOver = false
var lunarForecastApi = null

function lunarForecastOf(level) {
	if (!lunarForecastApi) {
		try {
			lunarForecastApi = Java.loadClass('dev.corgitaco.enhancedcelestials2core.EnhancedCelestials')
		} catch (e) {
			lunarGraceOver = true
			return null
		}
	}
	var forecast = lunarForecastApi.lunarForecastWorldData(level)
	return forecast.isPresent() ? forecast.get() : null
}

ServerEvents.tick(event => {
	if (lunarGraceOver || event.server.tickCount % 100 !== 0) return
	var level = event.server.overworld()
	var forecast = lunarForecastOf(level)
	if (!forecast) return
	var dayLength = forecast.getDimensionSettings().dayLength()
	var today = Math.floor(level.getDayTime() / dayLength)
	if (today >= LUNAR_GRACE_DAYS) {
		lunarGraceOver = true
		return
	}
	// Day 0 is tonight, so this also ends an event that is already up.
	for (var daysAhead = 0; daysAhead < LUNAR_GRACE_DAYS - today; daysAhead++) {
		forecast.removeLunarEvent(daysAhead)
	}
})
