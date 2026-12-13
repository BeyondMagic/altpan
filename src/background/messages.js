import { MSG } from "../shared/messages.js"
import { getExperiment } from "./experiment.js"

/**
 * @param {unknown} val
 * @returns {number | undefined}
 */
const optNum = (val) => (val != null && Number.isFinite(Number(val)) ? Number(val) : undefined)

/** @param {string} name @param {Promise<any>} call */
const logFailure = (name, call) =>
	call.then((res) => {
		if (!res?.ok) console.warn(`[AltPan] ${name} returned error:`, res)
		return res
	})

/**
 * Route a runtime message. Returns a promise (response) or undefined (not handled).
 * @param {any} msg
 * @param {{ tab?: { id?: number } }} sender
 */
export function handleMessage(msg, sender) {
	if (!msg?.type) return

	const api = getExperiment()

	if (msg.type === MSG.CHECK_STATUS) {
		if (!api) return Promise.resolve({ available: false })
		return api
			.getCapabilities()
			.then((/** @type {any} */ res) => ({ available: !!res?.available }))
			.catch((/** @type {unknown} */ err) => ({ available: false, error: String(err) }))
	}

	const tabId = sender.tab?.id
	if (tabId == null) return

	if (msg.type === MSG.VISUAL_PAN) {
		if (!api) return Promise.resolve({ ok: false, reason: "experiment-disabled" })
		return logFailure(
			"panVisual",
			api.panVisual({
				tabId,
				deltaX: Number(msg.deltaX) || 0,
				deltaY: Number(msg.deltaY) || 0,
				screenDeltaX: optNum(msg.screenDeltaX),
				screenDeltaY: optNum(msg.screenDeltaY),
				contentDpr: optNum(msg.contentDpr),
				phase: typeof msg.phase === "string" ? msg.phase : undefined,
				screenX: optNum(msg.screenX),
				screenY: optNum(msg.screenY),
				forceVisual: !!msg.forceVisual,
				debug: !!msg.debug,
			}),
		)
	}

	if (msg.type === MSG.VISUAL_ZOOM) {
		if (!api) return Promise.resolve({ ok: false, reason: "experiment-disabled" })
		return logFailure(
			"zoomVisual",
			api.zoomVisual({
				tabId,
				factor: Number(msg.factor) || 1.0,
				deltaY: Number(msg.deltaY) || 0,
				deltaMode: Number(msg.deltaMode) || 0,
				clientX: Number(msg.clientX) || 0,
				clientY: Number(msg.clientY) || 0,
				debug: !!msg.debug,
			}),
		)
	}
}
