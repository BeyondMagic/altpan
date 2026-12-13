import { createGestureController } from "./gesture.js"
import { createMomentumController } from "./momentum.js"
import { applyPanDelta } from "./scroll.js"
import { initSettingsSync } from "./settings.js"
import { createVisualPanQueue } from "./visual-pan.js"
import { createZoomHandler } from "./zoom.js"

const win = /** @type {Window & { __ALTPAN_INITIALIZED__?: boolean }} */ (window)

if (!win.__ALTPAN_INITIALIZED__) {
	win.__ALTPAN_INITIALIZED__ = true

	initSettingsSync()

	const visualPan = createVisualPanQueue()
	/** @param {EventTarget | null} targetEl @param {number} dx @param {number} dy */
	const applyPan = (targetEl, dx, dy) => applyPanDelta(targetEl, dx, dy, visualPan)

	/** @type {import("./momentum.js").MomentumController} */
	let momentum
	const gesture = createGestureController({
		visualPan,
		momentum: () => momentum,
		applyPan,
	})
	momentum = createMomentumController({
		applyPan,
		visualPan,
		isPanning: gesture.isPanning,
	})
	const onWheelZoom = createZoomHandler({
		cancelMomentum: (mode) => momentum.cancel(mode),
	})

	window.addEventListener("mousedown", gesture.onMouseDown, { capture: true, passive: false })
	window.addEventListener("mousemove", gesture.onMouseMove, { capture: true, passive: false })
	window.addEventListener("mouseup", gesture.onMouseUp, { capture: true, passive: false })
	window.addEventListener("wheel", onWheelZoom, { capture: true, passive: false })
	window.addEventListener("auxclick", gesture.onAuxClick, { capture: true, passive: false })
	window.addEventListener("click", gesture.onClick, { capture: true, passive: false })
	window.addEventListener("contextmenu", gesture.onContextMenu, { capture: true, passive: false })
	window.addEventListener("keyup", gesture.onKeyUp, { capture: true, passive: true })
	window.addEventListener("blur", gesture.onBlur, { capture: true, passive: true })
	document.addEventListener("visibilitychange", gesture.onVisibilityChange, {
		capture: true,
		passive: true,
	})

	// Any non-zoom user gesture cancels active kinetic momentum
	window.addEventListener("pointerdown", momentum.onInterrupt, { capture: true, passive: true })
	window.addEventListener("wheel", momentum.onInterrupt, { capture: true, passive: true })
	window.addEventListener("touchstart", momentum.onInterrupt, { capture: true, passive: true })
	window.addEventListener("keydown", momentum.onInterrupt, { capture: true, passive: true })
}
