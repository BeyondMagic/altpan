import { expect, test } from "bun:test"
import {
	isSynthesizedMomentumEcho,
	isSyntheticZoomEcho,
	wheelZoomFactor,
} from "../../../src/content/lib/zoom-math.js"

test("wheelZoomFactor converts pixel, line, and page deltaModes", () => {
	expect(wheelZoomFactor(-100, 0, 800)).toBeCloseTo(Math.exp(100 * 0.0008), 6)
	expect(wheelZoomFactor(3, 1, 800)).toBeCloseTo(Math.exp(-96 * 0.0008), 6)
	expect(wheelZoomFactor(1, 2, 1000)).toBeCloseTo(Math.exp(-1000 * 0.0008), 6)
})

test("isSyntheticZoomEcho matches within 150ms and rejects stale or different events", () => {
	const last = { sentAt: 1000, clientX: 200, clientY: 150, deltaY: -120, deltaMode: 0 }
	expect(
		isSyntheticZoomEcho({ clientX: 200.4, clientY: 149.8, deltaY: -120, deltaMode: 0 }, last, 1050),
	).toBe(true)
	expect(
		isSyntheticZoomEcho({ clientX: 200, clientY: 150, deltaY: -120, deltaMode: 0 }, last, 1200),
	).toBe(false)
	expect(
		isSyntheticZoomEcho({ clientX: 205, clientY: 150, deltaY: -120, deltaMode: 0 }, last, 1050),
	).toBe(false)
})

test("isSynthesizedMomentumEcho matches delta, screenDelta, or DPR-scaled screenDelta", () => {
	const last = {
		deltaX: 10,
		deltaY: -5,
		screenDeltaX: 20,
		screenDeltaY: -10,
		dpr: 2,
		sentAt: 500,
	}
	expect(
		isSynthesizedMomentumEcho({ type: "wheel", deltaMode: 0, deltaX: 10, deltaY: -5 }, last, 550),
	).toBe(true)
	expect(
		isSynthesizedMomentumEcho(
			{ type: "wheel", deltaMode: 0, deltaX: 40.1, deltaY: -20.1 },
			last,
			550,
		),
	).toBe(true)
	expect(
		isSynthesizedMomentumEcho({ type: "wheel", deltaMode: 0, deltaX: 10, deltaY: -5 }, last, 700),
	).toBe(false)
	expect(
		isSynthesizedMomentumEcho({ type: "keydown", deltaMode: 0, deltaX: 10, deltaY: -5 }, last, 550),
	).toBe(false)
})
