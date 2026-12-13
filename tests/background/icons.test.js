import { afterEach, expect, test } from "bun:test"
import { refreshIcon, setEnabled, toolbarIsDark } from "../../src/background/icons.js"
import { iconPaths } from "../../src/shared/icon-paths.js"
import { installBrowserMock, removeBrowserMock } from "../helpers/browser-mock.js"

afterEach(removeBrowserMock)

test("picks glyph tone opposite to the toolbar", () => {
	const id = (/** @type {string} */ p) => p
	expect(iconPaths(true, false, id)[16]).toBe("icons/icon-open-dark-16.png")
	expect(iconPaths(false, true, id)[96]).toBe("icons/icon-closed-light-96.png")
})

test("toolbarIsDark reads toolbar then frame", () => {
	expect(toolbarIsDark({ colors: { toolbar: "#151517" } })).toBe(true)
	expect(toolbarIsDark({ colors: { frame: [250, 250, 250] } })).toBe(false)
	expect(toolbarIsDark(undefined)).toBe(false)
})

test("setEnabled swaps the toolbar icon", () => {
	const { calls } = installBrowserMock()
	setEnabled(false)
	expect(calls.setIcon.at(-1).path[32]).toContain("icon-closed-dark-32.png")
	setEnabled(true)
	refreshIcon()
	expect(calls.setIcon.at(-1).path[32]).toContain("icon-open-dark-32.png")
})
