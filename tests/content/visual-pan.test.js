import { afterEach, expect, test } from "bun:test"
import { setSettings } from "../../src/content/settings.js"
import { createVisualPanQueue } from "../../src/content/visual-pan.js"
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

test("visualPan serializes in-flight messages and emits begin -> update -> end", async () => {
	const dom = installDom()
	cleanupDom = dom.cleanup

	/** @type {any[]} */
	const sent = []
	/** @type {Array<(v: unknown) => void>} */
	const resolvers = []

	installBrowserMock({
		runtime: {
			sendMessage: (/** @type {any} */ msg) => {
				sent.push(msg)
				return new Promise((resolve) => {
					resolvers.push(resolve)
				})
			},
		},
	})

	const q = createVisualPanQueue()
	q.setOrigin(100, 200)
	q.enqueue(10, 5)
	expect(sent).toHaveLength(1)
	expect(sent[0]).toMatchObject({
		phase: "begin",
		deltaX: 10,
		deltaY: 5,
		screenX: 100,
		screenY: 200,
	})

	// While first message is in-flight, additional deltas batch together
	q.enqueue(4, 2)
	q.enqueue(6, 3)
	q.requestEndAfterFlush()
	expect(sent).toHaveLength(1)

	const flush = () => new Promise((r) => setTimeout(r, 0))

	resolvers.shift()?.({ ok: true })
	await flush()

	expect(sent).toHaveLength(2)
	expect(sent[1]).toMatchObject({ phase: "update", deltaX: 10, deltaY: 5 })

	resolvers.shift()?.({ ok: true })
	await flush()

	expect(sent).toHaveLength(3)
	expect(sent[2]).toMatchObject({ phase: "end", deltaX: 0, deltaY: 0 })
	expect(q.isOpen()).toBe(false)
})

test("visualPan closeImmediately discards queued deltas and closes open gesture", async () => {
	const dom = installDom()
	cleanupDom = dom.cleanup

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

	const q = createVisualPanQueue()
	q.enqueue(12, 0)
	await Promise.resolve()
	await Promise.resolve()

	expect(q.isOpen()).toBe(true)
	q.closeImmediately()
	await Promise.resolve()
	await Promise.resolve()

	expect(sent.map((m) => m.phase)).toEqual(["begin", "end"])
	expect(q.isOpen()).toBe(false)
})
