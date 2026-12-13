/**
 * AltPan background script: icon state, settings defaults, popup-frame theme sync,
 * and routing of visual pan/zoom requests to the WebExtension Experiment.
 */
import { getBrowser, getStorageArea } from "../shared/browser.js"
import { refreshIcon, setEnabled, syncIconTone } from "./icons.js"
import { handleMessage } from "./messages.js"
import { initializeSettings } from "./settings.js"
import { syncPopupFrame } from "./theme-frame.js"

const b = /** @type {NonNullable<ReturnType<typeof getBrowser>>} */ (getBrowser())

async function init() {
	try {
		setEnabled(await initializeSettings())
	} catch (err) {
		console.error("[AltPan] Failed to initialize settings:", err)
	}
}

// Re-apply the icon every time the background script wakes up.
getStorageArea()
	?.get("enabled")
	.then((s) => setEnabled(s.enabled !== false))
	.catch(() => {})

b.runtime.onInstalled.addListener(init)
b.runtime.onStartup.addListener(init)

b.storage.onChanged.addListener((changes) => {
	if (changes.enabled) setEnabled(changes.enabled.newValue !== false)
})

b.runtime.onMessage.addListener(handleMessage)

if (b.theme?.onUpdated) {
	b.theme.onUpdated.addListener(({ theme }) => syncIconTone(theme))
	b.theme.onUpdated.addListener(syncPopupFrame)
	b.theme.getCurrent().then((theme) => {
		syncIconTone(theme)
		syncPopupFrame({ theme })
	})
}

refreshIcon()
