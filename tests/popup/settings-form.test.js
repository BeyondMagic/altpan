import { afterEach, expect, test } from "bun:test"
import { readFileSync } from "node:fs"
import { loadSettings, queryElements, saveSettings } from "../../src/popup/settings-form.js"
import { installBrowserMock, removeBrowserMock } from "../helpers/browser-mock.js"
import { installDom } from "../helpers/dom.js"

const POPUP_HTML = readFileSync(new URL("../../src/popup/index.html", import.meta.url), "utf8")

/** @type {(() => void) | undefined} */
let cleanupDom

afterEach(() => {
	cleanupDom?.()
	cleanupDom = undefined
	removeBrowserMock()
})

test("loadSettings populates controls from storage and syncs UI state", async () => {
	const dom = installDom(POPUP_HTML)
	cleanupDom = dom.cleanup
	const { store, calls } = installBrowserMock()
	store.enabled = false
	store.modifierKey = "Alt"
	store.sensitivity = 1.4
	store.momentumEnabled = false
	store.friction = 0.87
	store.blacklist = ["figma.com", "excalidraw.com"]

	const el = queryElements()
	await loadSettings(el)

	expect(el.enableToggle.checked).toBe(false)
	expect(el.modifierSelect.value).toBe("Alt")
	expect(el.sensitivityValue.textContent).toBe("1.4×")
	expect(el.frictionValue.textContent).toBe("Crisp")
	expect(el.blacklistInput.value).toBe("figma.com\nexcalidraw.com")
	expect(document.body.classList.contains("on")).toBe(false)
	expect(el.panels.inert).toBe(true)
	expect(el.frictionContainer.classList.contains("disabled")).toBe(true)
	expect(calls.setIcon.at(-1)?.path[32]).toContain("icon-closed-dark-32.png")
})

test("saveSettings writes normalized values back to storage", async () => {
	const dom = installDom(POPUP_HTML)
	cleanupDom = dom.cleanup
	const { store } = installBrowserMock()
	const el = queryElements()
	await loadSettings(el)

	el.enableToggle.checked = true
	el.modifierSelect.value = "Ctrl"
	el.pinchZoomSelect.value = "Alt"
	el.sensitivitySlider.value = "1.8"
	el.momentumToggle.checked = true
	el.frictionSlider.value = "0.95"
	el.forceVisualToggle.checked = true
	el.debugToggle.checked = true
	el.blacklistInput.value = "  FIGMA.COM \n\n Miro.com "

	await saveSettings(el)

	expect(store).toMatchObject({
		enabled: true,
		modifierKey: "Ctrl",
		pinchZoomModifier: "Alt",
		sensitivity: 1.8,
		momentumEnabled: true,
		friction: 0.95,
		forceVisualPan: true,
		debugMode: true,
		blacklist: ["figma.com", "miro.com"],
	})
	expect(document.body.classList.contains("on")).toBe(true)
	expect(el.panels.inert).toBe(false)
})
