import { getBrowser } from "../shared/browser.js"
import { debugLog, describeElement } from "./debug.js"
import { isNegligibleDelta } from "./lib/pan-math.js"
import { getSettings } from "./settings.js"

/**
 * Find the nearest scrollable ancestor element that can scroll on the needed axes.
 * @param {EventTarget | null} el
 * @param {boolean} needX
 * @param {boolean} needY
 * @returns {{ element: HTMLElement, canX: boolean, canY: boolean } | null}
 */
export function findScrollableAncestor(el, needX, needY) {
	let cur = /** @type {HTMLElement | null} */ (el instanceof Element ? el : null)
	while (cur && cur !== document.documentElement && cur !== document.body) {
		const style = window.getComputedStyle(cur)
		const ox = style.overflowX
		const oy = style.overflowY
		const canX = needX && (ox === "auto" || ox === "scroll") && cur.scrollWidth > cur.clientWidth
		const canY = needY && (oy === "auto" || oy === "scroll") && cur.scrollHeight > cur.clientHeight

		if (canX || canY) {
			return { element: cur, canX, canY }
		}
		cur = cur.parentElement
	}
	return null
}

/**
 * Apply a pan delta to an inner scrollable container, the zoomed visual viewport
 * (via APZ experiment), or the layout document viewport.
 * @param {EventTarget | null} startEl
 * @param {number} scrollX
 * @param {number} scrollY
 * @param {import("./visual-pan.js").VisualPanQueue} visualPan
 */
export function applyPanDelta(startEl, scrollX, scrollY, visualPan) {
	const settings = getSettings()
	let remX = scrollX
	let remY = scrollY

	if (startEl && !settings.forceVisualPan) {
		const ancestor = findScrollableAncestor(startEl, Math.abs(scrollX) > 0, Math.abs(scrollY) > 0)
		if (ancestor) {
			const el = ancestor.element
			const beforeX = el.scrollLeft
			const beforeY = el.scrollTop
			el.scrollBy({
				left: ancestor.canX ? scrollX : 0,
				top: ancestor.canY ? scrollY : 0,
				behavior: "instant",
			})
			const movedX = el.scrollLeft - beforeX
			const movedY = el.scrollTop - beforeY
			if (ancestor.canX) remX -= movedX
			if (ancestor.canY) remY -= movedY
			debugLog("ancestor scroll", {
				ancestor: describeElement(el),
				canX: ancestor.canX,
				canY: ancestor.canY,
				reqX: scrollX,
				reqY: scrollY,
				movedX,
				movedY,
				remX,
				remY,
			})
		}
	}

	const scale = window.visualViewport?.scale || 1.0
	const b = getBrowser()

	if ((scale > 1.02 || settings.forceVisualPan) && b?.runtime) {
		visualPan.enqueue(remX, remY)
		return
	}

	if (isNegligibleDelta(remX, remY)) return

	const beforeX = window.scrollX
	const beforeY = window.scrollY
	window.scrollBy({ left: remX, top: remY, behavior: "instant" })
	const movedX = window.scrollX - beforeX
	const movedY = window.scrollY - beforeY
	debugLog("dom scrollBy", {
		isTopFrame: window === window.top,
		scale,
		reqX: remX,
		reqY: remY,
		movedX,
		movedY,
		scrollX: window.scrollX,
		scrollY: window.scrollY,
	})
}
