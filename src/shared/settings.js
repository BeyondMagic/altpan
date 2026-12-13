/**
 * @typedef {"None" | "Alt" | "Shift" | "Ctrl" | "Meta"} Modifier
 * @typedef {"Off" | Modifier} ZoomModifier
 * @typedef {object} Settings
 * @property {boolean} enabled
 * @property {Modifier} modifierKey
 * @property {ZoomModifier} pinchZoomModifier
 * @property {number} sensitivity
 * @property {boolean} momentumEnabled
 * @property {number} friction
 * @property {boolean} forceVisualPan
 * @property {boolean} debugMode
 * @property {readonly string[]} blacklist
 */

/** @type {Readonly<Settings>} */
export const DEFAULT_SETTINGS = Object.freeze({
	enabled: true,
	modifierKey: "None",
	pinchZoomModifier: "Off",
	sensitivity: 0.5,
	momentumEnabled: true,
	friction: 0.92,
	forceVisualPan: false,
	debugMode: false,
	blacklist: Object.freeze(["figma.com", "miro.com", "maps.google.com"]),
})

/**
 * Merge stored values over the defaults.
 * @param {Partial<Settings> | null | undefined} stored
 * @returns {Settings}
 */
export function withDefaults(stored) {
	return /** @type {Settings} */ ({ ...DEFAULT_SETTINGS, ...(stored ?? {}) })
}

/**
 * Keys whose stored value is missing, with their default.
 * @param {Partial<Settings> | null | undefined} stored
 * @returns {Partial<Settings>}
 */
export function missingDefaults(stored) {
	/** @type {Record<string, unknown>} */
	const out = {}
	for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
		if (stored?.[/** @type {keyof Settings} */ (key)] === undefined) out[key] = value
	}
	return /** @type {Partial<Settings>} */ (out)
}
