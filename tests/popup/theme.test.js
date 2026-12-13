import { afterEach, expect, test } from "bun:test"
import { applyTheme } from "../../src/popup/theme.js"
import { installDom } from "../helpers/dom.js"

/** @type {(() => void) | undefined} */
let cleanupDom

afterEach(() => {
	cleanupDom?.()
	cleanupDom = undefined
})

test("applyTheme mirrors dark toolbar and falls back to high-contrast ink", () => {
	const dom = installDom()
	cleanupDom = dom.cleanup
	const root = /** @type {HTMLElement} */ (/** @type {unknown} */ (dom.document.documentElement))

	applyTheme({ colors: { toolbar: "#151517", toolbar_text: "#222222" } }, root)
	expect(root.classList.contains("dark")).toBe(true)
	expect(root.style.getPropertyValue("--bg")).toBe("#151517")
	expect(root.style.getPropertyValue("--ink")).toBe("#fdfdfd")
	expect(root.style.getPropertyValue("--surface")).toContain("var(--ink)")
})

test("applyTheme preserves readable toolbar_text and clears on empty theme", () => {
	const dom = installDom()
	cleanupDom = dom.cleanup
	const root = /** @type {HTMLElement} */ (/** @type {unknown} */ (dom.document.documentElement))

	applyTheme({ colors: { toolbar: [250, 250, 250], toolbar_text: "#111111" } }, root)
	expect(root.classList.contains("dark")).toBe(false)
	expect(root.style.getPropertyValue("--bg")).toBe("rgb(250,250,250)")
	expect(root.style.getPropertyValue("--ink")).toBe("#111111")

	applyTheme({ colors: {} }, root)
	expect(root.classList.contains("dark")).toBe(false)
	expect(root.style.getPropertyValue("--bg")).toBe("")
	expect(root.style.getPropertyValue("--ink")).toBe("")
})
