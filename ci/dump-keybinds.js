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
  Client.stop() // the run only needs the title screen
}
// ClientEvents.tick only fires in a world; the NeoForge tick also fires on the title screen.
NativeEvents.onEvent('net.neoforged.neoforge.client.event.ClientTickEvent$Post', event => skyloreDumpKeys('tick'))
ClientEvents.loggedIn(event => skyloreDumpKeys('login'))
