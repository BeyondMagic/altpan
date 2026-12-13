import { clampVelocity, stepVelocity } from "./lib/velocity.js"
import { isSynthesizedMomentumEcho } from "./lib/zoom-math.js"
import { getSettings } from "./settings.js"

/**
 * Create the kinetic momentum/inertia controller.
 * @param {{
 *   applyPan: (targetEl: EventTarget | null, dx: number, dy: number) => void,
 *   visualPan: import("./visual-pan.js").VisualPanQueue,
 *   isPanning: () => boolean,
 * }} deps
 */
export function createMomentumController({ applyPan, visualPan, isPanning }) {
	/** @type {number | null} */
	let momentumRafId = null

	/** @param {"immediate" | "flush" | "none"} [closeMode] */
	function cancel(closeMode = "immediate") {
		if (momentumRafId !== null) {
			cancelAnimationFrame(momentumRafId)
			momentumRafId = null
		}
		if (closeMode === "flush") {
			visualPan.requestEndAfterFlush()
		} else if (closeMode === "immediate") {
			visualPan.closeImmediately()
		}
	}

	/**
	 * @param {EventTarget | null} targetEl
	 * @param {number} initialVx
	 * @param {number} initialVy
	 */
	function start(targetEl, initialVx, initialVy) {
		cancel("none")

		const settings = getSettings()
		const friction = typeof settings.friction === "number" ? settings.friction : 0.92
		let { vx, vy } = clampVelocity(initialVx, initialVy)

		function step() {
			const next = stepVelocity(vx, vy, friction)
			if (!next) {
				cancel("flush")
				return
			}
			vx = next.vx
			vy = next.vy
			applyPan(targetEl, vx, vy)
			momentumRafId = requestAnimationFrame(step)
		}

		momentumRafId = requestAnimationFrame(step)
	}

	/** @param {Event} e */
	function onInterrupt(e) {
		if (
			isSynthesizedMomentumEcho(
				/** @type {WheelEvent} */ (e),
				visualPan.getLastSent(),
				performance.now(),
			)
		) {
			return
		}
		cancel(isPanning() ? "none" : "immediate")
	}

	return {
		start,
		cancel,
		onInterrupt,
		isActive: () => momentumRafId !== null,
	}
}

/** @typedef {ReturnType<typeof createMomentumController>} MomentumController */
