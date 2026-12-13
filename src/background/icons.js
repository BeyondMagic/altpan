import { getBrowser } from "../shared/browser.js"
import { isDark, parseColor } from "../shared/color.js"
import { iconPaths } from "../shared/icon-paths.js"

/**
 * Whether the toolbar colour of a theme is dark.
 * @param {browser._manifest.ThemeType | undefined} theme
 */
export function toolbarIsDark(theme) {
	const c = /** @type {Record<string, unknown> | undefined} */ (theme?.colors)
	const rgb = parseColor(c?.toolbar ?? c?.frame)
	return rgb ? isDark(rgb) : false
}

let enabled = true
let darkToolbar = false

export function refreshIcon() {
	const b = getBrowser()
	if (!b) return
	b.action.setIcon({ path: iconPaths(enabled, darkToolbar, (p) => b.runtime.getURL(p)) })
	b.action.setBadgeText({ text: "" })
}

/** @param {boolean} value */
export function setEnabled(value) {
	enabled = value
	refreshIcon()
}

/** @param {browser._manifest.ThemeType | undefined} theme */
export function syncIconTone(theme) {
	const dark = toolbarIsDark(theme)
	if (dark !== darkToolbar) {
		darkToolbar = dark
		refreshIcon()
	}
}
