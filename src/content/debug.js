import { getSettings } from "./settings.js"

/**
 * Format an element's tag/id/classes and overflow dimensions for debug logs.
 * @param {EventTarget | null} el
 * @returns {string | null}
 */
export function describeElement(el) {
	if (!el) return null
	if (el === document || el === window) return "DOCUMENT"
	const elem = /** @type {HTMLElement} */ (el)
	const tag = elem.tagName || "NODE"
	const id = elem.id ? `#${elem.id}` : ""
	const cls =
		typeof elem.className === "string" && elem.className.trim()
			? `.${elem.className.trim().split(/\s+/).slice(0, 3).join(".")}`
			: ""
	let extra = ""
	try {
		const cs = window.getComputedStyle(elem)
		extra = ` (ov=${cs.overflowX}/${cs.overflowY}, sw=${elem.scrollWidth}/${elem.clientWidth}, sh=${elem.scrollHeight}/${elem.clientHeight})`
	} catch {
		// Ignore
	}
	return `${tag}${id}${cls}${extra}`
}

/**
 * Emit a debug log entry when `debugMode` is enabled.
 * @param {string} event
 * @param {unknown} data
 */
export function debugLog(event, data) {
	if (!getSettings().debugMode) return
	console.info(`[AltPan Debug] ${event}`, data)
}
