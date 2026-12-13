import { afterEach, expect, test } from "bun:test"
import { setSettings } from "../../src/content/settings.js"
import { createZoomHandler } from "../../src/content/zoom.js"
import { installBrowserMock, removeBrowserMock } from "../helpers/browser-mock.js"
import { installDom } from "../helpers/dom.js"

/** @type {(() => void) | undefined} */
let cleanupDom

afterEach(() => {
	cleanupDom?.()
	cleanupDom = undefined
	removeBrowserMock()
	setSettings({})
})

/**
 * happy-dom's WheelEvent constructor omits MouseEvent fields, so attach them explicitly.
 * @param {{ altKey?: boolean, ctrlKey?: boolean, clientX?: number, clientY?: number, deltaY?: number, deltaMode?: number }} init
 */
function makeWheelEvent(init) {
	const ev = new WheelEvent("wheel", {
		deltaY: init.deltaY ?? 0,
		deltaMode: init.deltaMode ?? 0,
		cancelable: true,
	})
	return Object.assign(ev, {
		altKey: init.altKey ?? false,
		ctrlKey: init.ctrlKey ?? false,
		clientX: init.clientX ?? 0,
		clientY: init.clientY ?? 0,
	})
}

test("onWheelZoom dispatches visual_zoom and lets the synthetic echo pass through", () => {
	const dom = installDom()
	cleanupDom = dom.cleanup
	setSettings({ enabled: true, pinchZoomModifier: "Alt", blacklist: [] })

	/** @type {any[]} */
	const sent = []
	installBrowserMock({
		runtime: {
			sendMessage: async (/** @type {any} */ msg) => {
				sent.push(msg)
				return { ok: true }
			},
		},
	})

	let cancelled = 0
	const onWheelZoom = createZoomHandler({
		cancelMomentum: () => {
			cancelled += 1
		},
	})

	const first = makeWheelEvent({
		altKey: true,
		clientX: 120,
		clientY: 80,
		deltaY: -100,
		deltaMode: 0,
	})
	onWheelZoom(first)
	expect(first.defaultPrevented).toBe(true)
	expect(cancelled).toBe(1)
	expect(sent).toHaveLength(1)
	expect(sent[0]).toMatchObject({
		type: "altpan:visual_zoom",
		deltaY: -100,
		clientX: 120,
		clientY: 80,
	})

	// Immediate echo with same coordinates/delta should NOT be intercepted
	const echo = makeWheelEvent({
		altKey: true,
		clientX: 120,
		clientY: 80,
		deltaY: -100,
		deltaMode: 0,
	})
	onWheelZoom(echo)
	expect(echo.defaultPrevented).toBe(false)
	expect(sent).toHaveLength(1)
})

test("onWheelZoom ignores events when modifier is Off or inactive", () => {
	const dom = installDom()
	cleanupDom = dom.cleanup
	setSettings({ enabled: true, pinchZoomModifier: "Ctrl", blacklist: [] })

	/** @type {any[]} */
	const sent = []
	installBrowserMock({
		runtime: {
			sendMessage: async (/** @type {any} */ msg) => {
				sent.push(msg)
				return { ok: true }
			},
		},
	})

	const onWheelZoom = createZoomHandler({ cancelMomentum() {} })
	const ev = makeWheelEvent({ altKey: true, deltaY: -100 })
	onWheelZoom(ev)
	expect(ev.defaultPrevented).toBe(false)
	expect(sent).toHaveLength(0)
})
