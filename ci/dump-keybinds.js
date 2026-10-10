// CI only (copied into kubejs/client_scripts by .github/workflows/keybind-dump.yml, never shipped).
// Logs every registered keybind with its default and current key so conflicts can be listed.
let skyloreKeysDumped = false
function skyloreDumpKeys(when) {
  if (skyloreKeysDumped) return
  skyloreKeysDumped = true
  for (const k of Client.options.keyMappings) {
    console.info(`SKYKEY|${when}|${k.getName()}|${k.getCategory()}|${k.getDefaultKey().getName()}|${k.getDefaultKeyModifier()}|${k.getKey().getName()}|${k.getKeyModifier()}|${k.getKeyConflictContext()}`)
  }
  console.info('SKYKEY-DONE')
}
ClientEvents.tick(event => skyloreDumpKeys('tick'))
ClientEvents.loggedIn(event => skyloreDumpKeys('login'))
