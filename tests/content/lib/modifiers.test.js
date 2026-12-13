import { expect, test } from "bun:test"
import { isModifierActive } from "../../../src/content/lib/modifiers.js"

test("isModifierActive matches None and each modifier flag", () => {
	expect(isModifierActive({}, "None")).toBe(true)
	expect(isModifierActive({ altKey: true }, "Alt")).toBe(true)
	expect(isModifierActive({ altKey: false }, "Alt")).toBe(false)
	expect(isModifierActive({ shiftKey: true }, "Shift")).toBe(true)
	expect(isModifierActive({ ctrlKey: true }, "Ctrl")).toBe(true)
	expect(isModifierActive({ metaKey: true }, "Meta")).toBe(true)
	expect(isModifierActive({ altKey: true }, "Off")).toBe(false)
})
