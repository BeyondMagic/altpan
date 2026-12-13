import { expect, test } from "bun:test"
import { formatSensitivity, frictionLabel } from "../../src/popup/format.js"

test("frictionLabel maps low/mid/high friction", () => {
	expect(frictionLabel(0.86)).toBe("Crisp")
	expect(frictionLabel(0.92)).toBe("Normal")
	expect(frictionLabel(0.96)).toBe("Floaty")
})

test("formatSensitivity renders one decimal with multiplication sign", () => {
	expect(formatSensitivity(0.5)).toBe("0.5×")
	expect(formatSensitivity("1.25")).toBe("1.3×")
})
