import { getStorageArea } from "../shared/browser.js"
import { DEFAULT_SETTINGS, missingDefaults } from "../shared/settings.js"

/** Write any missing defaults to storage and return the effective `enabled` flag. */
export async function initializeSettings() {
	const storage = getStorageArea()
	if (!storage) return DEFAULT_SETTINGS.enabled
	const stored = await storage.get(null)
	const toSet = missingDefaults(stored)
	if (Object.keys(toSet).length > 0) await storage.set(toSet)
	return stored.enabled !== undefined ? !!stored.enabled : DEFAULT_SETTINGS.enabled
}
