import { Window } from "happy-dom"

const DOM_GLOBALS = /** @type {const} */ ([
	"window",
	"document",
	"HTMLElement",
	"Element",
	"Node",
	"Event",
	"KeyboardEvent",
	"MouseEvent",
	"WheelEvent",
	"CustomEvent",
	"CSSStyleSheet",
	"getComputedStyle",
	"requestAnimationFrame",
	"cancelAnimationFrame",
])

/**
 * Mount a fresh happy-dom Window onto globalThis for a test.
 * @param {string} [html]
 * @param {string} [url]
 */
export function installDom(
	html = "<!doctype html><html><body></body></html>",
	url = "https://example.com/",
) {
	const win = new Window({ url })
	win.document.write(html)
	win.document.close()

	/** @type {Map<string, PropertyDescriptor | undefined>} */
	const saved = new Map()
	for (const key of DOM_GLOBALS) {
		saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key))
		const val = key === "window" ? win : /** @type {any} */ (win)[key]
		if (val !== undefined) {
			Object.defineProperty(globalThis, key, { value: val, configurable: true, writable: true })
		}
	}

	return {
		window: win,
		document: win.document,
		cleanup() {
			for (const [key, desc] of saved) {
				if (desc) Object.defineProperty(globalThis, key, desc)
				else delete (/** @type {any} */ (globalThis)[key])
			}
			win.happyDOM.close()
		},
	}
}
