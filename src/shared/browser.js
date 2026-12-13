/**
 * Single seam for the WebExtension API so tests can replace `globalThis.browser`.
 * @returns {typeof browser | undefined}
 */
export function getBrowser() {
	return /** @type {any} */ (globalThis).browser
}

/** Storage area used for settings (sync if available, else local). */
export function getStorageArea() {
	const b = getBrowser()
	return b?.storage ? (b.storage.sync ?? b.storage.local) : undefined
}
