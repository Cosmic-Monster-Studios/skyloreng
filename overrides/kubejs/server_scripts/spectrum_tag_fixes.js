// Spectrum tag fixes (2026-09-22)
// c:gems referenced spectrum:gemstone_shards as an ITEM; Spectrum only defines the TAG
// #spectrum:gemstone_shards. Remove the dead item id and bind the real tag so gem
// consumers still see citrine/topaz/moonstone/onyx/amethyst shards.
ServerEvents.tags('item', event => {
  event.remove('c:gems', 'spectrum:gemstone_shards')
  event.add('c:gems', '#spectrum:gemstone_shards')
})
