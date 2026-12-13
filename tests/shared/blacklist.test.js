import { expect, test } from "bun:test"
import { isBlacklisted, parseBlacklist } from "../../src/shared/blacklist.js"

test("parseBlacklist trims, lowercases and drops blanks", () => {
	expect(parseBlacklist(" Figma.com \n\n  miro.COM")).toEqual(["figma.com", "miro.com"])
})

test("isBlacklisted matches host and subdomains only", () => {
	const list = ["figma.com"]
	expect(isBlacklisted("figma.com", list)).toBe(true)
	expect(isBlacklisted("www.figma.com", list)).toBe(true)
	expect(isBlacklisted("notfigma.com", list)).toBe(false)
	expect(isBlacklisted("", list)).toBe(false)
	expect(isBlacklisted("a.com", null)).toBe(false)
	expect(isBlacklisted("a.com", [" ", ""])).toBe(false)
})
