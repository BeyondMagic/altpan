const SIZES = [16, 32, 48, 96]

/**
 * Toolbar icon files per size. The glyph colour contrasts the toolbar.
 * @param {boolean} enabled
 * @param {boolean} darkToolbar
 * @param {(path: string) => string} resolve
 * @returns {Record<number, string>}
 */
export function iconPaths(enabled, darkToolbar, resolve) {
	const state = enabled ? "open" : "closed"
	const tone = darkToolbar ? "light" : "dark"
	return Object.fromEntries(SIZES.map((s) => [s, resolve(`icons/icon-${state}-${tone}-${s}.png`)]))
}
