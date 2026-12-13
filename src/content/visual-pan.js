import { getBrowser } from "../shared/browser.js"
import { MSG } from "../shared/messages.js"
import { debugLog } from "./debug.js"
import { shouldFlushVisualPan } from "./lib/pan-math.js"
import { getSettings } from "./settings.js"

/**
 * Create a serialized visual-pan message queue that batches deltas while an APZ
 * message is in flight and guarantees proper begin/update/end gesture phases.
 */
export function createVisualPanQueue() {
	let isPanInFlight = false
	let queuedVisualX = 0
	let queuedVisualY = 0
	let visualGestureOpen = false
	let pendingVisualEnd = false
	let pendingCloseFirst = false
	/** @type {number | null} */
	let startPanScreenX = null
	/** @type {number | null} */
	let startPanScreenY = null

	/** @type {import("./lib/zoom-math.js").MomentumSentRecord} */
	let lastSent = {
		deltaX: 0,
		deltaY: 0,
		screenDeltaX: 0,
		screenDeltaY: 0,
		dpr: 1,
		sentAt: 0,
	}

	/** @param {Record<string, unknown>} payload */
	function dispatchMessage(payload) {
		const b = getBrowser()
		if (!b?.runtime) return
		isPanInFlight = true
		b.runtime
			.sendMessage(payload)
			.then((res) => {
				if (getSettings().debugMode) {
					debugLog("visual_pan result", {
						dx: payload.deltaX,
						dy: payload.deltaY,
						phase: payload.phase,
						res,
					})
				}
				if (!res?.ok) {
					console.warn("[AltPan] visual_pan failed, falling back to scrollBy:", res)
					const dx = Number(payload.deltaX) || 0
					const dy = Number(payload.deltaY) || 0
					if (dx || dy) {
						window.scrollBy({ left: dx, top: dy, behavior: "instant" })
					}
				}
			})
			.catch((err) => {
				console.warn("[AltPan] visual_pan sendMessage failed:", err)
				const dx = Number(payload.deltaX) || 0
				const dy = Number(payload.deltaY) || 0
				if (dx || dy) {
					window.scrollBy({ left: dx, top: dy, behavior: "instant" })
				}
			})
			.finally(() => {
				isPanInFlight = false
				pump()
			})
	}

	function dispatchEndMessage() {
		const settings = getSettings()
		dispatchMessage({
			type: MSG.VISUAL_PAN,
			deltaX: 0,
			deltaY: 0,
			screenDeltaX: 0,
			screenDeltaY: 0,
			contentDpr: window.devicePixelRatio || 1,
			phase: "end",
			screenX: typeof startPanScreenX === "number" ? startPanScreenX : undefined,
			screenY: typeof startPanScreenY === "number" ? startPanScreenY : undefined,
			forceVisual: !!settings.forceVisualPan,
			debug: !!settings.debugMode,
		})
	}

	function pump() {
		const b = getBrowser()
		if (isPanInFlight || !b?.runtime) return

		if (pendingCloseFirst) {
			pendingCloseFirst = false
			if (visualGestureOpen) {
				visualGestureOpen = false
				dispatchEndMessage()
				return
			}
		}

		const curScale = window.visualViewport?.scale || 1.0
		if (shouldFlushVisualPan(queuedVisualX, queuedVisualY, curScale, pendingVisualEnd)) {
			const dx = queuedVisualX
			const dy = queuedVisualY
			queuedVisualX = 0
			queuedVisualY = 0

			const dpr = window.devicePixelRatio || 1
			const screenDeltaX = dx * curScale
			const screenDeltaY = dy * curScale
			const phase = visualGestureOpen ? "update" : "begin"
			visualGestureOpen = true

			lastSent = {
				deltaX: dx,
				deltaY: dy,
				screenDeltaX,
				screenDeltaY,
				dpr,
				sentAt: performance.now(),
			}

			const settings = getSettings()
			dispatchMessage({
				type: MSG.VISUAL_PAN,
				deltaX: dx,
				deltaY: dy,
				screenDeltaX,
				screenDeltaY,
				contentDpr: dpr,
				phase,
				screenX: typeof startPanScreenX === "number" ? startPanScreenX : undefined,
				screenY: typeof startPanScreenY === "number" ? startPanScreenY : undefined,
				forceVisual: !!settings.forceVisualPan,
				debug: !!settings.debugMode,
			})
			return
		}

		if (pendingVisualEnd) {
			pendingVisualEnd = false
			queuedVisualX = 0
			queuedVisualY = 0
			if (visualGestureOpen) {
				visualGestureOpen = false
				dispatchEndMessage()
			}
		}
	}

	return {
		/** @param {number} screenX @param {number} screenY */
		setOrigin(screenX, screenY) {
			startPanScreenX = screenX
			startPanScreenY = screenY
		},
		resetQueue() {
			queuedVisualX = 0
			queuedVisualY = 0
			pendingVisualEnd = false
		},
		/** @param {number} dx @param {number} dy */
		enqueue(dx, dy) {
			if (dx === 0 && dy === 0) return
			queuedVisualX += dx
			queuedVisualY += dy
			pump()
		},
		closeImmediately() {
			if (!visualGestureOpen) {
				queuedVisualX = 0
				queuedVisualY = 0
				pendingVisualEnd = false
				return
			}
			queuedVisualX = 0
			queuedVisualY = 0
			pendingVisualEnd = false
			pendingCloseFirst = true
			pump()
		},
		requestEndAfterFlush() {
			if (!visualGestureOpen) return
			pendingVisualEnd = true
			pump()
		},
		getLastSent() {
			return lastSent
		},
		isOpen() {
			return visualGestureOpen
		},
	}
}

/** @typedef {ReturnType<typeof createVisualPanQueue>} VisualPanQueue */
