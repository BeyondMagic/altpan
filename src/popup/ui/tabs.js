/** Wire up the Basic/Advanced tablist (click and arrow keys). */
export function initTabs() {
	const tabs = /** @type {HTMLElement[]} */ (Array.from(document.querySelectorAll(".tab")))

	/** @param {HTMLElement} tab */
	function select(tab) {
		for (const t of tabs) {
			const on = t === tab
			t.classList.toggle("active", on)
			t.setAttribute("aria-selected", String(on))
			t.tabIndex = on ? 0 : -1
			const panel = document.getElementById(t.getAttribute("aria-controls") ?? "")
			if (panel) panel.hidden = !on
		}
	}

	tabs.forEach((tab, i) => {
		tab.addEventListener("click", () => select(tab))
		tab.addEventListener("keydown", (e) => {
			if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return
			const next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length]
			select(next)
			next.focus()
		})
	})
}
