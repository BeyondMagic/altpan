import { getBrowser, getStorageArea } from "../shared/browser.js"
import { DEFAULT_SETTINGS, withDefaults } from "../shared/settings.js"

/** @type {import("../shared/settings.js").Settings} */
let current = { ...DEFAULT_SETTINGS }

/** Return the live content-script settings object. */
export function getSettings() {
	return current
}

/**
 * Override settings directly (useful for tests).
 * @param {Partial<import("../shared/settings.js").Settings>} next
 */
export function setSettings(next) {
	current = withDefaults(next)
}

/** Load settings from extension storage and subscribe to live updates. */
export function initSettingsSync() {
	try {
		const storage = getStorageArea()
		if (storage) {
			storage
				.get(null)
				.then((data) => {
					if (data && typeof data === "object") {
						current = withDefaults(data)
					}
				})
				.catch((err) => {
					console.warn("[AltPan] Storage load fallback:", err)
				})
		}
	} catch {
		// Ignore context invalidated
	}

	const b = getBrowser()
	b?.storage?.onChanged?.addListener((changes, area) => {
		if (area === "sync" || area === "local") {
			/** @type {Record<string, unknown>} */
			const updated = { ...current }
			for (const key of Object.keys(changes)) {
				updated[key] = changes[key].newValue
			}
			current = /** @type {import("../shared/settings.js").Settings} */ (updated)
		}
	})
}
