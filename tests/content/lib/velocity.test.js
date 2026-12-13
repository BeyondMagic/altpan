import { expect, test } from "bun:test"
import {
	clampVelocity,
	computeReleaseVelocity,
	pruneSamples,
	stepVelocity,
} from "../../../src/content/lib/velocity.js"

test("pruneSamples drops stale samples and caps to latest 8", () => {
	const samples = Array.from({ length: 12 }, (_, i) => ({
		scrollX: i,
		scrollY: 0,
		dt: 10,
		time: i < 2 ? 10 : 100 + i * 5,
	}))
	const kept = pruneSamples(samples, 160, 90, 8)
	expect(kept).toHaveLength(8)
	expect(kept[0].scrollX).toBe(4)
	expect(kept.at(-1)?.scrollX).toBe(11)
})

test("computeReleaseVelocity averages recent samples and enforces launch threshold", () => {
	const fast = [
		{ scrollX: 10, scrollY: 0, dt: 16.67, time: 950 },
		{ scrollX: 10, scrollY: 0, dt: 16.67, time: 970 },
	]
	const v = computeReleaseVelocity(fast, 1000)
	expect(v).not.toBeNull()
	expect(v?.vx).toBeCloseTo(10, 4)
	expect(v?.vy).toBe(0)

	const slow = [{ scrollX: 0.5, scrollY: 0, dt: 16.67, time: 990 }]
	expect(computeReleaseVelocity(slow, 1000)).toBeNull()

	const stale = [{ scrollX: 20, scrollY: 0, dt: 16.67, time: 800 }]
	expect(computeReleaseVelocity(stale, 1000)).toBeNull()
})

test("clampVelocity caps magnitude while preserving direction", () => {
	const clamped = clampVelocity(300, 400, 90)
	expect(Math.hypot(clamped.vx, clamped.vy)).toBeCloseTo(90, 6)
	expect(clamped.vx / clamped.vy).toBeCloseTo(0.75, 6)

	expect(clampVelocity(10, 20, 90)).toEqual({ vx: 10, vy: 20 })
})

test("stepVelocity decays by friction and stops below threshold", () => {
	const next = stepVelocity(10, 0, 0.9, 0.25)
	expect(next).toEqual({ vx: 9, vy: 0 })
	expect(stepVelocity(0.2, 0, 0.9, 0.25)).toBeNull()
})
