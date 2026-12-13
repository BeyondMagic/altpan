import { expect, test } from "bun:test"
import { DEFAULT_SETTINGS, missingDefaults, withDefaults } from "../../src/shared/settings.js"

test("withDefaults overlays stored values", () => {
	expect(withDefaults({ sensitivity: 1 }).sensitivity).toBe(1)
	expect(withDefaults(null)).toEqual(DEFAULT_SETTINGS)
})

test("missingDefaults only returns absent keys", () => {
	const missing = missingDefaults({ enabled: false })
	expect("enabled" in missing).toBe(false)
	expect(missing.friction).toBe(DEFAULT_SETTINGS.friction)
})
