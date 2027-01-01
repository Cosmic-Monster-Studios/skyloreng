// kubejs/startup_scripts/biome_region_order.js
// The same biomes in every session.
//
// TerraBlender hands out biome regions by their place in a list, and the biome mods add theirs while mods load in
// parallel, so the list came out in another order on some launches (28 of 186 for the Overworld, 42 of 186 for the
// Nether). New chunks of an existing world then got a different biome layout, cut off along the old chunks.
//
// This sorts the list once every mod is done. The order below is the one most launches had, so worlds keep the layout
// they have; changing it moves the biomes of every world. Mods that are not listed follow in alphabetical order.

var BIOME_MOD_ORDER = ['biomesoplenty', 'biomeswevegone', 'ars_nouveau', 'netherdescent']

function sortBiomeRegions(Regions, type) {
	var added = []
	Regions.get(type).forEach(function (region) {
		var mod = String(region.getName().getNamespace())
		// TerraBlender's own region with the vanilla biomes is always the first one and stays there
		if (mod === 'minecraft') return
		// throws for a region that was added under another name, as that one could not be taken out again below
		Regions.getIndex(type, region.getName())
		var place = BIOME_MOD_ORDER.indexOf(mod)
		added.push({ region: region, mod: mod, place: place < 0 ? BIOME_MOD_ORDER.length : place, was: added.length })
	})
	// a mod's own regions stay in the order it added them
	added.sort(function (a, b) {
		if (a.place !== b.place) return a.place - b.place
		if (a.mod !== b.mod) return a.mod < b.mod ? -1 : 1
		return a.was - b.was
	})
	added.forEach(function (r) { Regions.remove(type, r.region.getName()) })
	added.forEach(function (r) { Regions.register(r.region) })
	return added.map(function (r) { return String(r.region.getName()) }).join(', ')
}

StartupEvents.postInit(event => {
	if (!Platform.isLoaded('terrablender')) return
	try {
		// loaded here and not at the top: the class reads TerraBlender's config, which is not there yet at that point
		var Regions = Java.loadClass('terrablender.api.Regions')
		var RegionType = Java.loadClass('terrablender.api.RegionType')
		console.info('[Skylore] biome_region_order: Overworld: ' + sortBiomeRegions(Regions, RegionType.OVERWORLD))
		console.info('[Skylore] biome_region_order: Nether: ' + sortBiomeRegions(Regions, RegionType.NETHER))
	} catch (err) {
		console.warn('[Skylore] biome_region_order: the order was left as it is (' + err + ')')
	}
})
