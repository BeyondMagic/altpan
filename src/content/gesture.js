import { isBlacklisted } from "../shared/blacklist.js"
import { injectGrabbingCursor, removeGrabbingCursor } from "./cursor.js"
import { debugLog, describeElement } from "./debug.js"
import { isModifierActive } from "./lib/modifiers.js"
import { panDelta } from "./lib/pan-math.js"
import { computeReleaseVelocity, pruneSamples } from "./lib/velocity.js"
import { findScrollableAncestor } from "./scroll.js"
import { getSettings } from "./settings.js"

/**
 * Create the core middle-click drag gesture lifecycle controller.
 * @param {{
 *   visualPan: import("./visual-pan.js").VisualPanQueue,
 *   momentum: () => import("./momentum.js").MomentumController,
 *   applyPan: (targetEl: EventTarget | null, dx: number, dy: number) => void,
 * }} deps
 */
export function createGestureController({ visualPan, momentum, applyPan }) {
	let isPanning = false
	let justFinishedPan = false
	/** @type {EventTarget | null} */
	let startTargetElement = null

	let lastScreenX = 0
	let lastScreenY = 0
	let lastTimestamp = 0
	/** @type {import("./lib/velocity.js").VelocitySample[]} */
	let velocitySamples = []

	let pendingDx = 0
	let pendingDy = 0
	/** @type {number | null} */
	let panRafId = null

	function cancelPanRaf() {
		if (panRafId !== null) {
			cancelAnimationFrame(panRafId)
			panRafId = null
		}
	}

	function flushPendingPan() {
		if (pendingDx === 0 && pendingDy === 0) return
		const dx = pendingDx
		const dy = pendingDy
		pendingDx = 0
		pendingDy = 0

		const scale = window.visualViewport?.scale || 1.0
		const { scrollX, scrollY } = panDelta(dx, dy, scale, getSettings().sensitivity)
		applyPan(startTargetElement, scrollX, scrollY)
	}

	function dispatchPendingPan() {
		panRafId = null
		if (!isPanning) return
		flushPendingPan()
	}

	/** @param {boolean} launchMomentum */
	function endPan(launchMomentum) {
		if (!isPanning) return
		isPanning = false

		cancelPanRaf()
		flushPendingPan()

		justFinishedPan = true
		setTimeout(() => {
			justFinishedPan = false
		}, 150)

		removeGrabbingCursor()

		const settings = getSettings()
		let launchedMomentum = false
		if (launchMomentum && settings.momentumEnabled && velocitySamples.length > 0) {
			const vel = computeReleaseVelocity(velocitySamples, performance.now())
			if (vel) {
				launchedMomentum = true
				momentum().start(startTargetElement, vel.vx, vel.vy)
			}
		}

		if (!launchedMomentum) {
			visualPan.requestEndAfterFlush()
		}
	}

	/** @param {MouseEvent} e */
	function onMouseDown(e) {
		if (e.button !== 1) return
		const settings = getSettings()

		if (!settings.enabled) {
			debugLog("ignored mousedown (disabled)", {
				isTopFrame: window === window.top,
				href: window.location.href,
			})
			return
		}

		if (isBlacklisted(window.location.hostname, settings.blacklist)) {
			debugLog("ignored mousedown (blacklisted)", { hostname: window.location.hostname })
			return
		}

		if (!isModifierActive(e, settings.modifierKey)) {
			debugLog("ignored mousedown (modifier inactive)", {
				expected: settings.modifierKey,
				alt: e.altKey,
				shift: e.shiftKey,
				ctrl: e.ctrlKey,
				meta: e.metaKey,
			})
			return
		}

		// Suppress Firefox's built-in auto-scroll icon, link opening, and X11 paste
		e.preventDefault()
		e.stopImmediatePropagation()

		momentum().cancel("immediate")
		cancelPanRaf()
		pendingDx = 0
		pendingDy = 0
		visualPan.resetQueue()
		isPanning = true
		startTargetElement = e.target
		lastScreenX = e.screenX
		lastScreenY = e.screenY
		const dpr = window.devicePixelRatio || 1
		visualPan.setOrigin(e.screenX * dpr, e.screenY * dpr)
		lastTimestamp = performance.now()
		velocitySamples = []

		if (settings.debugMode) {
			const vv = window.visualViewport
			const docEl = document.documentElement
			const ancestor = findScrollableAncestor(e.target, true, true)
			debugLog("pan start", {
				isTopFrame: window === window.top,
				href: window.location.href,
				scale: vv ? vv.scale : 1.0,
				vvOffset: vv ? `${vv.offsetLeft}, ${vv.offsetTop}` : null,
				vvPage: vv ? `${vv.pageLeft}, ${vv.pageTop}` : null,
				docScroll: `${window.scrollX}, ${window.scrollY}`,
				docSize: docEl
					? `${docEl.scrollWidth}/${docEl.clientWidth} x ${docEl.scrollHeight}/${docEl.clientHeight}`
					: null,
				target: describeElement(e.target),
				ancestor: ancestor ? describeElement(ancestor.element) : null,
			})
		}

		injectGrabbingCursor()
	}

	/** @param {MouseEvent} e */
	function onMouseMove(e) {
		if (!isPanning) return
		const settings = getSettings()

		if (!isModifierActive(e, settings.modifierKey)) {
			endPan(true)
			return
		}

		e.preventDefault()
		e.stopImmediatePropagation()

		const now = performance.now()
		const dx = e.screenX - lastScreenX
		const dy = e.screenY - lastScreenY
		const dt = now - lastTimestamp

		if (dx === 0 && dy === 0) return

		lastScreenX = e.screenX
		lastScreenY = e.screenY
		lastTimestamp = now

		pendingDx += dx
		pendingDy += dy

		if (dt > 0) {
			const scale = window.visualViewport?.scale || 1.0
			const { scrollX, scrollY } = panDelta(dx, dy, scale, settings.sensitivity)
			velocitySamples.push({ scrollX, scrollY, dt, time: now })
			velocitySamples = pruneSamples(velocitySamples, now)
		}

		if (!panRafId) {
			panRafId = requestAnimationFrame(dispatchPendingPan)
		}
	}

	/** @param {MouseEvent} e */
	function onMouseUp(e) {
		if (!isPanning) return
		if (e.button === 1) {
			e.preventDefault()
			e.stopImmediatePropagation()
			endPan(true)
		}
	}

	/** @param {MouseEvent} e */
	function onAuxClick(e) {
		if (
			e.button === 1 &&
			(isPanning || justFinishedPan || isModifierActive(e, getSettings().modifierKey))
		) {
			e.preventDefault()
			e.stopImmediatePropagation()
		}
	}

	/** @param {MouseEvent} e */
	function onClick(e) {
		if (justFinishedPan || (e.button === 1 && isModifierActive(e, getSettings().modifierKey))) {
			e.preventDefault()
			e.stopImmediatePropagation()
		}
	}

	/** @param {MouseEvent} e */
	function onContextMenu(e) {
		if (isPanning || justFinishedPan) {
			e.preventDefault()
			e.stopImmediatePropagation()
		}
	}

	/** @param {KeyboardEvent} e */
	function onKeyUp(e) {
		if (isPanning && !isModifierActive(e, getSettings().modifierKey)) {
			endPan(true)
		}
	}

	function onBlur() {
		if (isPanning) endPan(false)
		momentum().cancel("immediate")
	}

	function onVisibilityChange() {
		if (document.hidden) {
			if (isPanning) endPan(false)
			momentum().cancel("immediate")
		}
	}

	return {
		isPanning: () => isPanning,
		onMouseDown,
		onMouseMove,
		onMouseUp,
		onAuxClick,
		onClick,
		onContextMenu,
		onKeyUp,
		onBlur,
		onVisibilityChange,
	}
}
