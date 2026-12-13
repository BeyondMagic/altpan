/**
 * Check whether the configured modifier key is active on a mouse/wheel/keyboard event.
 * @param {{ altKey?: boolean, shiftKey?: boolean, ctrlKey?: boolean, metaKey?: boolean }} e
 * @param {string} keyName
 * @returns {boolean}
 */
export function isModifierActive(e, keyName) {
	switch (keyName) {
		case "None":
			return true
		case "Alt":
			return Boolean(e.altKey)
		case "Shift":
			return Boolean(e.shiftKey)
		case "Ctrl":
			return Boolean(e.ctrlKey)
		case "Meta":
			return Boolean(e.metaKey)
		default:
			return false
	}
}
