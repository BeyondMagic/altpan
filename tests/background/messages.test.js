import { afterEach, expect, test } from "bun:test"
import { handleMessage } from "../../src/background/messages.js"
import { installBrowserMock, removeBrowserMock } from "../helpers/browser-mock.js"

afterEach(removeBrowserMock)

test("ignores messages without a type", () => {
	installBrowserMock()
	expect(handleMessage({}, {})).toBeUndefined()
})

test("reports unavailable experiment", async () => {
	installBrowserMock()
	expect(await handleMessage({ type: "altpan:check_status" }, {})).toEqual({ available: false })
	expect(await handleMessage({ type: "altpan:visual_pan" }, { tab: { id: 1 } })).toEqual({
		ok: false,
		reason: "experiment-disabled",
	})
})

test("forwards pan with sanitised numbers", async () => {
	/** @type {any[]} */
	const seen = []
	installBrowserMock({
		altpan: {
			panVisual: async (/** @type {any} */ o) => {
				seen.push(o)
				return { ok: true }
			},
		},
	})
	await handleMessage(
		{ type: "altpan:visual_pan", deltaX: "4", phase: "begin" },
		{ tab: { id: 7 } },
	)
	expect(seen[0]).toMatchObject({
		tabId: 7,
		deltaX: 4,
		deltaY: 0,
		phase: "begin",
		forceVisual: false,
	})
	expect(handleMessage({ type: "altpan:visual_pan" }, {})).toBeUndefined()
})
