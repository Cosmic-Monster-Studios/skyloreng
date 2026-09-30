// Camp-legal Ad Astra path: worse than the machines / oil well.
ServerEvents.recipes(function (event) {
	event.blasting('ad_astra:steel_ingot', 'minecraft:iron_ingot', 0.4, 400)
	event.smelting('ad_astra:steel_ingot', 'minecraft:iron_ingot', 0.4, 400)
	event.shapeless('ad_astra:steel_plate', ['ad_astra:steel_ingot', 'ad_astra:steel_ingot'])
	event.shapeless('ad_astra:fuel_bucket', [
		'minecraft:coal_block',
		'minecraft:coal_block',
		'minecraft:coal_block',
		'minecraft:coal_block',
		'minecraft:coal_block',
		'minecraft:lava_bucket',
		'minecraft:lava_bucket',
		'minecraft:iron_ingot',
		'minecraft:iron_ingot',
	])
})
