import { expect, test } from "bun:test"
import { contrastRatio, isDark, luminance, parseColor } from "../../src/shared/color.js"

test("parses hex, rgb and arrays", () => {
	expect(parseColor("#fff")).toEqual([255, 255, 255])
	expect(parseColor("#151517")).toEqual([21, 21, 23])
	expect(parseColor("rgb(1, 2, 3)")).toEqual([1, 2, 3])
	expect(parseColor("rgba(1 2 3 / 0.5)")).toEqual([1, 2, 3])
	expect(parseColor([10, 20, 30, 1])).toEqual([10, 20, 30])
})

test("rejects garbage", () => {
	expect(parseColor("banana")).toBeNull()
	expect(parseColor(undefined)).toBeNull()
	expect(parseColor("#12")).toBeNull()
})

test("luminance and contrast", () => {
	expect(luminance([255, 255, 255])).toBeCloseTo(1)
	expect(luminance([0, 0, 0])).toBe(0)
	expect(contrastRatio([0, 0, 0], [255, 255, 255])).toBeCloseTo(21)
	expect(isDark([21, 21, 23])).toBe(true)
	expect(isDark([246, 248, 250])).toBe(false)
})
