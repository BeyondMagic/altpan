import { isBlacklisted } from "../shared/blacklist.js"
import { getBrowser } from "../shared/browser.js"
import { MSG } from "../shared/messages.js"
import { debugLog } from "./debug.js"
import { isModifierActive } from "./lib/modifiers.js"
import { isSyntheticZoomEcho, wheelZoomFactor } from "./lib/zoom-math.js"
import { getSettings } from "./settings.js"

/**
 * Create the modifier+wheel cursor-centered pinch-zoom handler with anti-loop echo guard.
 * @param {{ cancelMomentum: (mode?: "immediate" | "flush" | "none") => void }} deps
 */
export function createZoomHandler({ cancelMomentum }) {
	/** @type {import("./lib/zoom-math.js").SyntheticZoomRecord} */
	let lastSyntheticZoom = {
		sentAt: 0,
		clientX: 0,
		clientY: 0,
		deltaY: 0,
		deltaMode: 0,
	}

	/** @param {WheelEvent} e */
	return function onWheelZoom(e) {
		const settings = getSettings()
		const mod = settings.pinchZoomModifier
		if (!mod || mod === "Off") return
		if (!settings.enabled || isBlacklisted(window.location.hostname, settings.blacklist)) return
		if (!isModifierActive(e, mod)) return
		if (!e.deltaY) return

		const now = performance.now()
		if (isSyntheticZoomEcho(e, lastSyntheticZoom, now)) {
			// Allow our own synthesized APZ zoom wheel event to reach Firefox natively
			lastSyntheticZoom.sentAt = 0
			return
		}

		e.preventDefault()
		e.stopImmediatePropagation()
		cancelMomentum()

		lastSyntheticZoom = {
			sentAt: now,
			clientX: e.clientX,
			clientY: e.clientY,
			deltaY: e.deltaY,
			deltaMode: e.deltaMode,
		}

		const factor = wheelZoomFactor(e.deltaY, e.deltaMode, window.innerHeight)
		const b = getBrowser()
		if (b?.runtime) {
			b.runtime
				.sendMessage({
					type: MSG.VISUAL_ZOOM,
					factor,
					deltaY: e.deltaY,
					deltaMode: e.deltaMode,
					clientX: e.clientX,
					clientY: e.clientY,
					debug: !!settings.debugMode,
				})
				.then((res) => {
					if (getSettings().debugMode) {
						debugLog("wheel zoom result", {
							deltaY: e.deltaY,
							deltaMode: e.deltaMode,
							clientX: e.clientX,
							clientY: e.clientY,
							res,
						})
					}
				})
				.catch((err) => {
					console.warn("[AltPan] visual_zoom sendMessage failed:", err)
				})
		}
	}
}
