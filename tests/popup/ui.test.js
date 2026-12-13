import { afterEach, expect, test } from "bun:test"
import { enhanceSelect } from "../../src/popup/ui/dropdown.js"
import { paintRange } from "../../src/popup/ui/ranges.js"
import { initTabs } from "../../src/popup/ui/tabs.js"
import { installDom } from "../helpers/dom.js"

/** @type {(() => void) | undefined} */
let cleanupDom

afterEach(() => {
	cleanupDom?.()
	cleanupDom = undefined
})

test("paintRange sets --p CSS variable from min/max/value", () => {
	const dom = installDom('<input type="range" id="r" min="0" max="100" value="50">')
	cleanupDom = dom.cleanup
	const input = /** @type {HTMLInputElement} */ (document.getElementById("r"))

	paintRange(input)
	expect(input.style.getPropertyValue("--p")).toBe("calc(12px + (100% - 24px) * 0.5)")
})

test("initTabs switches active tab and panel on click and ArrowRight", () => {
	const dom = installDom(`
		<div class="tabs" role="tablist">
			<button type="button" class="tab active" role="tab" id="t1" aria-selected="true" aria-controls="p1">One</button>
			<button type="button" class="tab" role="tab" id="t2" aria-selected="false" aria-controls="p2" tabindex="-1">Two</button>
		</div>
		<div id="p1"></div>
		<div id="p2" hidden></div>
	`)
	cleanupDom = dom.cleanup
	initTabs()

	const t1 = /** @type {HTMLElement} */ (document.getElementById("t1"))
	const t2 = /** @type {HTMLElement} */ (document.getElementById("t2"))
	const p1 = /** @type {HTMLElement} */ (document.getElementById("p1"))
	const p2 = /** @type {HTMLElement} */ (document.getElementById("p2"))

	t2.click()
	expect(t2.classList.contains("active")).toBe(true)
	expect(t2.getAttribute("aria-selected")).toBe("true")
	expect(p1.hidden).toBe(true)
	expect(p2.hidden).toBe(false)

	t2.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }))
	expect(t1.classList.contains("active")).toBe(true)
	expect(p1.hidden).toBe(false)
	expect(p2.hidden).toBe(true)
})

test("enhanceSelect opens listbox, chooses option, and dispatches change", () => {
	const dom = installDom(`
		<label for="mod">Modifier</label>
		<select id="mod">
			<option value="None">None</option>
			<option value="Alt">Alt</option>
			<option value="Shift">Shift</option>
		</select>
	`)
	cleanupDom = dom.cleanup
	const select = /** @type {HTMLSelectElement} */ (document.getElementById("mod"))
	const refresh = enhanceSelect(select)

	const trigger = /** @type {HTMLButtonElement} */ (document.querySelector(".dd-trigger"))
	const list = /** @type {HTMLUListElement} */ (document.querySelector(".dd-list"))
	const options = /** @type {NodeListOf<HTMLLIElement>} */ (document.querySelectorAll(".dd-option"))

	expect(trigger.textContent).toBe("None")
	expect(list.hidden).toBe(true)

	let changed = 0
	select.addEventListener("change", () => {
		changed += 1
	})

	trigger.click()
	expect(list.hidden).toBe(false)
	options[1].click()

	expect(select.value).toBe("Alt")
	expect(trigger.textContent).toBe("Alt")
	expect(list.hidden).toBe(true)
	expect(changed).toBe(1)

	select.value = "Shift"
	refresh()
	expect(trigger.textContent).toBe("Shift")
})
