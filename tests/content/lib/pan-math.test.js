import { expect, test } from "bun:test"
import {
	isNegligibleDelta,
	panDelta,
	shouldFlushVisualPan,
} from "../../../src/content/lib/pan-math.js"

test("panDelta inverts and scales pointer movement by viewport scale and sensitivity", () => {
	expect(panDelta(20, -10, 2, 0.5)).toEqual({ scrollX: -5, scrollY: 2.5 })
	expect(panDelta(10, 0, 0, 1)).toEqual({ scrollX: -10, scrollY: -0 })
})

test("shouldFlushVisualPan applies normal and flush-end thresholds", () => {
	expect(shouldFlushVisualPan(0.05, 0, 1, false)).toBe(false)
	expect(shouldFlushVisualPan(0.12, 0, 1, false)).toBe(true)
	expect(shouldFlushVisualPan(0.05, 0, 3, false)).toBe(true)
	expect(shouldFlushVisualPan(0.01, 0, 1, true)).toBe(true)
	expect(shouldFlushVisualPan(0.001, 0, 1, true)).toBe(false)
})

test("isNegligibleDelta filters sub-pixel noise", () => {
	expect(isNegligibleDelta(0.05, -0.05)).toBe(true)
	expect(isNegligibleDelta(0.06, 0)).toBe(false)
})
