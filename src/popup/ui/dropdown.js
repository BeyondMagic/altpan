/**
 * Replace a native <select> by an accessible custom dropdown. The select stays the
 * source of truth and still fires `change`.
 * @param {HTMLSelectElement} select
 * @returns {() => void} refresh the label/selection from the select's value
 */
export function enhanceSelect(select) {
	const wrap = document.createElement("div")
	wrap.className = "dd"

	const trigger = document.createElement("button")
	trigger.type = "button"
	trigger.className = "dd-trigger"
	trigger.setAttribute("aria-haspopup", "listbox")
	trigger.setAttribute("aria-expanded", "false")

	const label = document.createElement("span")
	const chevron = document.createElement("span")
	chevron.className = "dd-chevron"
	chevron.setAttribute("aria-hidden", "true")
	trigger.append(label, chevron)

	const list = document.createElement("ul")
	list.className = "dd-list"
	list.setAttribute("role", "listbox")
	list.hidden = true

	const title = document.querySelector(`label[for="${select.id}"]`)
	if (title) {
		list.setAttribute("aria-label", title.textContent ?? "")
		title.addEventListener("click", (e) => {
			e.preventDefault()
			trigger.focus()
		})
	}

	const items = Array.from(select.options).map((opt) => {
		const li = document.createElement("li")
		li.className = "dd-option"
		li.setAttribute("role", "option")
		li.dataset.value = opt.value
		li.textContent = opt.textContent
		list.appendChild(li)
		return li
	})

	let activeIdx = 0

	/** @param {number} i */
	function setActive(i) {
		activeIdx = (i + items.length) % items.length
		items.forEach((li, n) => {
			li.classList.toggle("active", n === activeIdx)
		})
	}

	function refresh() {
		const idx = Math.max(0, select.selectedIndex)
		label.textContent = select.options[idx].textContent
		items.forEach((li, n) => {
			li.setAttribute("aria-selected", String(n === idx))
		})
	}

	function open() {
		wrap.classList.add("open")
		list.hidden = false
		trigger.setAttribute("aria-expanded", "true")
		setActive(Math.max(0, select.selectedIndex))
	}

	function close() {
		wrap.classList.remove("open")
		list.hidden = true
		trigger.setAttribute("aria-expanded", "false")
	}

	/** @param {number} i */
	function choose(i) {
		select.selectedIndex = i
		refresh()
		close()
		select.dispatchEvent(new Event("change", { bubbles: true }))
	}

	trigger.addEventListener("click", () => (list.hidden ? open() : close()))
	items.forEach((li, n) => {
		li.addEventListener("mouseenter", () => setActive(n))
		li.addEventListener("click", () => {
			choose(n)
			trigger.focus()
		})
	})

	trigger.addEventListener("keydown", (e) => {
		const isOpen = !list.hidden
		if (e.key === "ArrowDown" || e.key === "ArrowUp") {
			e.preventDefault()
			if (!isOpen) open()
			else setActive(activeIdx + (e.key === "ArrowDown" ? 1 : -1))
		} else if (e.key === "Enter" || e.key === " ") {
			e.preventDefault()
			if (isOpen) choose(activeIdx)
			else open()
		} else if (e.key === "Escape" && isOpen) {
			e.preventDefault()
			e.stopPropagation()
			close()
		} else if (e.key === "Tab") {
			close()
		}
	})

	document.addEventListener("click", (e) => {
		if (!wrap.contains(/** @type {Node} */ (e.target))) close()
	})

	wrap.append(trigger, list)
	select.after(wrap)
	refresh()
	return refresh
}
