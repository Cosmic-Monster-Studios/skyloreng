// Croptopia oatmeal uses #c:oats but the mod only defines #c:oat (empty ingredient warning).
ServerEvents.tags('item', event => {
  event.add('c:oats', 'croptopia:oat')
})
