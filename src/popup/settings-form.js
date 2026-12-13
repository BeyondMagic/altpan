import { parseBlacklist } from "../shared/blacklist.js"
import { getBrowser, getStorageArea } from "../shared/browser.js"
import { iconPaths } from "../shared/icon-paths.js"
import { withDefaults } from "../shared/settings.js"
import { formatSensitivity, frictionLabel } from "./format.js"
import { paintRange } from "./ui/ranges.js"

/** @param {string} id */
const byId = (id) => /** @type {any} */ (document.getElementById(id))

export function queryElements() {
	return {
		enableToggle: /** @type {HTMLInputElement} */ (byId("enable-toggle")),
		modifierSelect: /** @type {HTMLSelectElement} */ (byId("modifier-select")),
		pinchZoomSelect: /** @type {HTMLSelectElement} */ (byId("pinch-zoom-select")),
		sensitivitySlider: /** @type {HTMLInputElement} */ (byId("sensitivity-slider")),
		sensitivityValue: /** @type {HTMLElement} */ (byId("sensitivity-value")),
		momentumToggle: /** @type {HTMLInputElement} */ (byId("momentum-toggle")),
		frictionContainer: /** @type {HTMLElement} */ (byId("friction-container")),
		frictionSlider: /** @type {HTMLInputElement} */ (byId("friction-slider")),
		frictionValue: /** @type {HTMLElement} */ (byId("friction-value")),
		blacklistInput: /** @type {HTMLTextAreaElement} */ (byId("blacklist-input")),
		addCurrentBtn: /** @type {HTMLButtonElement} */ (byId("add-current-btn")),
		forceVisualToggle: /** @type {HTMLInputElement} */ (byId("force-visual-toggle")),
		debugToggle: /** @type {HTMLInputElement} */ (byId("debug-toggle")),
		experimentStatus: /** @type {HTMLElement} */ (byId("experiment-status")),
		experimentHelp: /** @type {HTMLElement} */ (byId("experiment-help")),
		panels: /** @type {HTMLElement} */ (byId("panels")),
	}
}

/** @typedef {ReturnType<typeof queryElements>} Elements */

/** Toolbar icon follows the toggle immediately, using the popup's current theme tone. */
function setToolbarIcon(/** @type {boolean} */ enabled) {
	const b = getBrowser()
	if (!b) return
	const dark = document.documentElement.classList.contains("dark")
	try {
		b.action.setIcon({ path: iconPaths(enabled, dark, (p) => b.runtime.getURL(p)) })
	} catch {
		// ignore: background re-applies on wake
	}
}

/** @param {Elements} el */
export function syncUi(el) {
	const on = el.enableToggle.checked
	document.body.classList.toggle("on", on)
	setToolbarIcon(on)
	el.panels.inert = !on
	el.frictionContainer.classList.toggle("disabled", !el.momentumToggle.checked)
	paintRange(el.sensitivitySlider)
	paintRange(el.frictionSlider)
}

/**
 * Fill the form from storage.
 * @param {Elements} el
 */
export async function loadSettings(el) {
	const stored = await getStorageArea()?.get(null)
	const s = withDefaults(stored)

	el.enableToggle.checked = s.enabled
	el.modifierSelect.value = s.modifierKey
	el.pinchZoomSelect.value = s.pinchZoomModifier
	el.sensitivitySlider.value = String(s.sensitivity)
	el.sensitivityValue.textContent = formatSensitivity(s.sensitivity)
	el.momentumToggle.checked = s.momentumEnabled
	el.frictionSlider.value = String(s.friction)
	el.frictionValue.textContent = frictionLabel(Number(s.friction))
	el.blacklistInput.value = (s.blacklist || []).join("\n")
	el.forceVisualToggle.checked = !!s.forceVisualPan
	el.debugToggle.checked = !!s.debugMode
	syncUi(el)
}

/**
 * Read the form and persist it.
 * @param {Elements} el
 */
export async function saveSettings(el) {
	await getStorageArea()?.set({
		enabled: el.enableToggle.checked,
		modifierKey: el.modifierSelect.value,
		pinchZoomModifier: el.pinchZoomSelect.value,
		sensitivity: Number.parseFloat(el.sensitivitySlider.value),
		momentumEnabled: el.momentumToggle.checked,
		friction: Number.parseFloat(el.frictionSlider.value),
		forceVisualPan: el.forceVisualToggle.checked,
		debugMode: el.debugToggle.checked,
		blacklist: parseBlacklist(el.blacklistInput.value),
	})
	syncUi(el)
}
