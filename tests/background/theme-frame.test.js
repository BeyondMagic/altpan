import { afterEach, expect, test } from "bun:test"
import { alreadyApplied, frameColors, syncPopupFrame } from "../../src/background/theme-frame.js"
import { installBrowserMock, removeBrowserMock } from "../helpers/browser-mock.js"

afterEach(removeBrowserMock)

const theme = { colors: { toolbar: "#ffffff", toolbar_text: "rgb(20,20,20)" } }

test("derives popup colours from the toolbar", () => {
	expect(frameColors(theme)).toEqual({
		popup: "rgb(255,255,255)",
		popup_text: "rgb(20,20,20)",
		borderA: "rgba(20,20,20,0.2)",
		borderB: "rgba(20,20,20,0.21)",
	})
	expect(frameColors({ colors: {} })).toBeNull()
})

test("supports named/hsl colours and enforces high-contrast ink polarity", () => {
	expect(frameColors({ colors: { toolbar: "hsl(0, 0%, 10%)", toolbar_text: "white" } })).toEqual({
		popup: "rgb(26,26,26)",
		popup_text: "rgb(255,255,255)",
		borderA: "rgba(255,255,255,0.2)",
		borderB: "rgba(255,255,255,0.21)",
	})
	// Dark toolbar with wrong-polarity dark text falls back to light ink
	expect(frameColors({ colors: { toolbar: "#151517", toolbar_text: "#111111" } })).toEqual({
		popup: "rgb(21,21,23)",
		popup_text: "rgb(253,253,253)",
		borderA: "rgba(253,253,253,0.2)",
		borderB: "rgba(253,253,253,0.21)",
	})
	// Light toolbar with missing text falls back to dark ink
	expect(frameColors({ colors: { toolbar: "#ffffff" } })).toEqual({
		popup: "rgb(255,255,255)",
		popup_text: "rgb(20,20,20)",
		borderA: "rgba(20,20,20,0.2)",
		borderB: "rgba(20,20,20,0.21)",
	})
})

test("loop guard recognises our own output", () => {
	const f = /** @type {NonNullable<ReturnType<typeof frameColors>>} */ (frameColors(theme))
	expect(alreadyApplied(theme, f)).toBe(false)
	expect(
		alreadyApplied({ colors: { ...theme.colors, popup: f.popup, popup_border: f.borderB } }, f),
	).toBe(true)
})

test("applies immediately, then a second pass with the latest theme", async () => {
	const { calls } = installBrowserMock({
		theme: {
			update: (/** @type {unknown[]} */ ...a) => calls.themeUpdate.push(a),
			getCurrent: async () => ({ colors: { toolbar: "#000000", toolbar_text: "#ffffff" } }),
		},
	})
	syncPopupFrame({ theme, windowId: 3 })
	expect(calls.themeUpdate).toHaveLength(1)
	await new Promise((r) => setTimeout(r, 250))
	expect(calls.themeUpdate).toHaveLength(2)
	const second = calls.themeUpdate[1][1]
	expect(second.colors.popup).toBe("rgb(0,0,0)")
	expect(second.colors.popup_border).toBe("rgba(255,255,255,0.21)")
})
