import { afterEach, expect, test } from "bun:test"
import { createMomentumController } from "../../src/content/momentum.js"
import { installDom } from "../helpers/dom.js"

/** @type {(() => void) | undefined} */
let cleanupDom

afterEach(() => {
	cleanupDom?.()
	cleanupDom = undefined
})

test("momentum ignores synthesized wheel echo and cancels on genuine user input", () => {
	const dom = installDom()
	cleanupDom = dom.cleanup

	let closedImmediate = 0
	const lastSent = {
		deltaX: 8,
		deltaY: -4,
		screenDeltaX: 8,
		screenDeltaY: -4,
		dpr: 1,
		sentAt: performance.now(),
	}

	const visualPan = /** @type {any} */ ({
		getLastSent: () => lastSent,
		closeImmediately: () => {
			closedImmediate += 1
		},
		requestEndAfterFlush() {},
	})

	const momentum = createMomentumController({
		applyPan() {},
		visualPan,
		isPanning: () => false,
	})

	// Synthesized echo matching lastSent should NOT trigger cancel
	momentum.onInterrupt(new WheelEvent("wheel", { deltaX: 8, deltaY: -4, deltaMode: 0 }))
	expect(closedImmediate).toBe(0)

	// Genuine user wheel with different delta cancels momentum immediately
	momentum.onInterrupt(new WheelEvent("wheel", { deltaX: 0, deltaY: 120, deltaMode: 0 }))
	expect(closedImmediate).toBe(1)

	// Keydown cancels momentum immediately
	momentum.onInterrupt(new KeyboardEvent("keydown", { key: "Escape" }))
	expect(closedImmediate).toBe(2)
})
