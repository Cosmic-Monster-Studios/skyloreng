// Drop third-party login/system spam. Keep Skylore greetings (Four Pillars / Atmos).
// NeoForge posts ClientChatReceivedEvent$System for sendSystemMessage / most ads —
// listening only on the parent class never sees those.
const BLOCK = [
	'Makeship',
	'Starbuncle plush is now available',
	'Create Aeronautics: Toolgun',
	'Enhanced Celestials 2 translation settings',
	'[Neo Vitae] New ore materials',
	'[Neo Vitae] A game restart is required',
]

function shouldBlock(text) {
	if (!text) return false
	if (text.indexOf('Four Pillars') !== -1) return false
	for (let i = 0; i < BLOCK.length; i++) {
		if (text.indexOf(BLOCK[i]) !== -1) return true
	}
	return false
}

function filterChat(event) {
	try {
		const msg = event.getMessage()
		if (!msg) return
		const text = String(msg.getString())
		if (!shouldBlock(text)) return
		event.setCanceled(true)
	} catch (e) {}
}

try {
	NativeEvents.onEvent(
		'net.neoforged.neoforge.client.event.ClientChatReceivedEvent$System',
		filterChat,
	)
	NativeEvents.onEvent(
		'net.neoforged.neoforge.client.event.ClientChatReceivedEvent',
		filterChat,
	)
	console.info('[Skylore] silence_login_ads: system+base chat filters armed')
} catch (err) {
	console.warn('[Skylore] silence_login_ads: NativeEvents not bound (' + err + ')')
}
